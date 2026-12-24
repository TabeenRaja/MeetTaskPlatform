from datetime import timedelta

from django.utils import timezone
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.team_context import IsTeamLead, get_team_membership
from apps.tasks.models import Task


def _rate(on_time, late):
    """Percentage of finished tasks with a deadline that were finished on time."""
    return round(on_time * 100 / (on_time + late)) if on_time + late else None


class AnalyticsView(APIView):
    """Team Lead only. Every number is limited to the selected team."""
    permission_classes = [IsTeamLead]

    def get(self, request):
        try:
            count = int(request.query_params.get("weeks", 8))
        except ValueError:
            count = 8
        count = min(max(count, 1), 52)

        team = get_team_membership(request).team
        tasks = list(Task.objects.for_team(team).select_related("assignee"))
        today = timezone.localdate()
        monday = today - timedelta(days=today.weekday())
        weeks = {}
        for i in range(count - 1, -1, -1):
            start = monday - timedelta(weeks=i)
            weeks[start] = {"week_start": start.isoformat(), "total": 0, "done": 0, "completed_in_week": 0}

        def week_of(moment):
            day = timezone.localtime(moment).date()
            return weeks.get(day - timedelta(days=day.weekday()))

        people = {}
        totals = {"total": len(tasks), "done": 0, "overdue": 0}
        for t in tasks:
            done = t.status == "DONE"
            person = people.setdefault(t.assignee_id, {
                "id": t.assignee_id, "name": t.assignee.display_name,
                "assigned": 0, "done": 0, "on_time": 0, "late": 0, "overdue": 0})
            person["assigned"] += 1
            if done:
                totals["done"] += 1
                person["done"] += 1
                if t.deadline and t.completed_at:
                    on_time = timezone.localtime(t.completed_at).date() <= t.deadline
                    person["on_time" if on_time else "late"] += 1
            elif t.status != "IN_REVIEW" and t.deadline and t.deadline < today:
                totals["overdue"] += 1
                person["overdue"] += 1

            created = week_of(t.created_at)
            if created:
                created["total"] += 1
                created["done"] += done
            if done and t.completed_at:
                finished = week_of(t.completed_at)
                if finished:
                    finished["completed_in_week"] += 1

        employees = sorted(people.values(), key=lambda p: (-p["assigned"], p["name"]))
        for p in employees:
            p["on_time_rate"] = _rate(p["on_time"], p["late"])
        totals["on_time_rate"] = _rate(sum(p["on_time"] for p in employees), sum(p["late"] for p in employees))
        return Response({"weeks": list(weeks.values()), "totals": totals, "employees": employees})
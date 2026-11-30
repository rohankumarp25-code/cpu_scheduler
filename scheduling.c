#include "scheduling.h"
#include "string.h"
#include <limits.h>
void scheduleFCFS(Process processes[], int count, GanttChart *chart)
{
    if (count <= 0)
        return;

    resetSchedulingData(processes, count);
    chart->count = 0;

    // Create an array of indices
    int order[MAX_PROCESSES];

    for (int i = 0; i < count; i++)
        order[i] = i;

    // Stable sorting by arrival time (Bubble Sort)
    for (int i = 0; i < count - 1; i++)
    {
        for (int j = 0; j < count - i - 1; j++)
        {
            if (processes[order[j]].arrivalTime >
                processes[order[j + 1]].arrivalTime)
            {
                int temp = order[j];
                order[j] = order[j + 1];
                order[j + 1] = temp;
            }
        }
    }

    int currentTime = 0;

    // Schedule processes
    for (int i = 0; i < count; i++)
    {
        int index = order[i];

        // Handle CPU idle time
        if (processes[index].arrivalTime > currentTime)
        {
            chart->entries[chart->count].processID = -1;
            chart->entries[chart->count].startTime = currentTime;
            chart->entries[chart->count].endTime =
                processes[index].arrivalTime;

            chart->count++;

            currentTime = processes[index].arrivalTime;
        }

        // Record execution start
        processes[index].firstStartTime = currentTime;

        // Calculate completion time
        currentTime += processes[index].burstTime;

        processes[index].completionTime = currentTime;
        processes[index].remainingTime = 0;
        processes[index].state = TERMINATED;

        // Add to Gantt chart
        chart->entries[chart->count].processID =
            processes[index].processID;

        chart->entries[chart->count].startTime =
            processes[index].firstStartTime;

        chart->entries[chart->count].endTime =
            processes[index].completionTime;

        chart->count++;
    }

    // Calculate individual metrics
    calculateMetrics(processes, count);
}
void scheduleSJF(Process processes[], int count, GanttChart *chart)
{
    if (count <= 0)
        return;

    resetSchedulingData(processes, count);
    chart->count = 0;

    int currentTime = 0;
    int completed = 0;

    while (completed < count)
    {
        int shortestIndex = -1;
        int shortestBurst = INT_MAX;

        // Find the shortest available process
        for (int i = 0; i < count; i++)
        {
            if (processes[i].state != TERMINATED &&
                processes[i].arrivalTime <= currentTime)
            {
                if (processes[i].burstTime < shortestBurst)
                {
                    shortestBurst = processes[i].burstTime;
                    shortestIndex = i;
                }
            }
        }

        // No process has arrived yet: CPU is idle
        if (shortestIndex == -1)
        {
            int nextArrival = INT_MAX;

            for (int i = 0; i < count; i++)
            {
                if (processes[i].state != TERMINATED &&
                    processes[i].arrivalTime < nextArrival)
                {
                    nextArrival = processes[i].arrivalTime;
                }
            }

            chart->entries[chart->count].processID = -1;
            chart->entries[chart->count].startTime = currentTime;
            chart->entries[chart->count].endTime = nextArrival;
            chart->count++;

            currentTime = nextArrival;
            continue;
        }

        // Execute selected process
        processes[shortestIndex].firstStartTime = currentTime;

        int startTime = currentTime;
        currentTime += processes[shortestIndex].burstTime;

        processes[shortestIndex].completionTime = currentTime;
        processes[shortestIndex].remainingTime = 0;
        processes[shortestIndex].state = TERMINATED;

        // Add execution to Gantt chart
        chart->entries[chart->count].processID =
            processes[shortestIndex].processID;

        chart->entries[chart->count].startTime = startTime;
        chart->entries[chart->count].endTime = currentTime;

        chart->count++;
        completed++;
    }

    calculateMetrics(processes, count);
}
void schedulePriority(Process processes[], int count, GanttChart *chart)
{
    if (count <= 0)
        return;

    resetSchedulingData(processes, count);
    chart->count = 0;

    int currentTime = 0;
    int completed = 0;

    while (completed < count)
    {
        int selectedIndex = -1;
        int highestPriority = INT_MAX;

        for (int i = 0; i < count; i++)
        {
            if (processes[i].state != TERMINATED &&
                processes[i].arrivalTime <= currentTime)
            {
                if (processes[i].priority < highestPriority)
                {
                    highestPriority = processes[i].priority;
                    selectedIndex = i;
                }
                else if (processes[i].priority == highestPriority &&
                         selectedIndex != -1 &&
                         processes[i].arrivalTime <
                         processes[selectedIndex].arrivalTime)
                {
                    selectedIndex = i;
                }
            }
        }

        // CPU idle
        if (selectedIndex == -1)
        {
            int nextArrival = INT_MAX;

            for (int i = 0; i < count; i++)
            {
                if (processes[i].state != TERMINATED &&
                    processes[i].arrivalTime < nextArrival)
                {
                    nextArrival = processes[i].arrivalTime;
                }
            }

            chart->entries[chart->count].processID = -1;
            chart->entries[chart->count].startTime = currentTime;
            chart->entries[chart->count].endTime = nextArrival;
            chart->count++;

            currentTime = nextArrival;
            continue;
        }

        int startTime = currentTime;

        processes[selectedIndex].firstStartTime = currentTime;

        currentTime += processes[selectedIndex].burstTime;

        processes[selectedIndex].completionTime = currentTime;
        processes[selectedIndex].remainingTime = 0;
        processes[selectedIndex].state = TERMINATED;

        chart->entries[chart->count].processID =
            processes[selectedIndex].processID;

        chart->entries[chart->count].startTime = startTime;
        chart->entries[chart->count].endTime = currentTime;

        chart->count++;
        completed++;
    }

    calculateMetrics(processes, count);
}
void scheduleRR(Process processes[], int count,
                int timeQuantum, GanttChart *chart)
{
    if (count <= 0 || timeQuantum <= 0)
        return;

    resetSchedulingData(processes, count);
    chart->count = 0;

    Queue q;
    initializeQueue(&q);

    int currentTime = 0;
    int completed = 0;
    int added[MAX_PROCESSES] = {0};

    while (completed < count)
    {
        // Add all processes that have arrived
        for (int i = 0; i < count; i++)
        {
            if (!added[i] &&
                processes[i].arrivalTime <= currentTime)
            {
                enqueue(&q, processes[i].processID);
                added[i] = 1;
            }
        }

        // CPU idle
        if (isQueueEmpty(&q))
        {
            int nextArrival = INT_MAX;

            for (int i = 0; i < count; i++)
            {
                if (!added[i] &&
                    processes[i].arrivalTime < nextArrival)
                {
                    nextArrival = processes[i].arrivalTime;
                }
            }

            chart->entries[chart->count].processID = -1;
            chart->entries[chart->count].startTime = currentTime;
            chart->entries[chart->count].endTime = nextArrival;
            chart->count++;

            currentTime = nextArrival;
            continue;
        }

        int processID;
        dequeue(&q, &processID);

        // Find process using its ID
        int index = -1;

        for (int i = 0; i < count; i++)
        {
            if (processes[i].processID == processID)
            {
                index = i;
                break;
            }
        }

        if (index == -1)
            continue;

        // Record first execution time
        if (processes[index].firstStartTime == -1)
            processes[index].firstStartTime = currentTime;

        int startTime = currentTime;

        // Determine execution duration
        int executionTime;

        if (processes[index].remainingTime > timeQuantum)
            executionTime = timeQuantum;
        else
            executionTime = processes[index].remainingTime;

        currentTime += executionTime;
        processes[index].remainingTime -= executionTime;

        // Add execution interval to Gantt chart
        chart->entries[chart->count].processID = processID;
        chart->entries[chart->count].startTime = startTime;
        chart->entries[chart->count].endTime = currentTime;
        chart->count++;

        // Add newly arrived processes to queue
        for (int i = 0; i < count; i++)
        {
            if (!added[i] &&
                processes[i].arrivalTime <= currentTime)
            {
                enqueue(&q, processes[i].processID);
                added[i] = 1;
            }
        }

        // Check whether process completed
        if (processes[index].remainingTime == 0)
        {
            processes[index].completionTime = currentTime;
            processes[index].state = TERMINATED;
            completed++;
        }
        else
        {
            enqueue(&q, processID);
        }
    }

    calculateMetrics(processes, count);
}
void resetSchedulingData(Process processes[], int count)
{
    for (int i = 0; i < count; i++)
    {
        processes[i].remainingTime = processes[i].burstTime;
        processes[i].firstStartTime = -1;
        processes[i].completionTime = -1;
        processes[i].turnaroundTime = 0;
        processes[i].waitingTime = 0;
        processes[i].responseTime = -1;
        processes[i].state = NEW;
    }
}
void calculateMetrics(Process processes[], int count){
    if(count<=0){
        printf("process list is empty");
        return;
    }
    int i=0;
    while(i<count){
        processes[i].turnaroundTime=processes[i].completionTime-processes[i].arrivalTime;
        processes[i].waitingTime=processes[i].turnaroundTime-processes[i].burstTime;
          processes[i].responseTime=processes[i].firstStartTime-processes[i].arrivalTime;
        i++;
    }
   
}
void calculateAverages(Process processes[], int count,
                       double *avgWaitingTime,
                       double *avgTurnaroundTime,
                       double *avgResponseTime){
    if (count <= 0) {
        *avgWaitingTime = 0;
        *avgTurnaroundTime = 0;
        *avgResponseTime = 0;
        return;
    }

    *avgWaitingTime = 0;
    *avgTurnaroundTime = 0;
    *avgResponseTime = 0;
    for (int i = 0; i < count; i++) {
        *avgWaitingTime += processes[i].waitingTime;
        *avgTurnaroundTime += processes[i].turnaroundTime;
        *avgResponseTime += processes[i].responseTime;
    }

    *avgWaitingTime /= count;
    *avgTurnaroundTime /= count;
    *avgResponseTime /= count;
}
void displayGanttChart(GanttChart *chart)
{
    if (chart->count == 0) {
        printf("No Gantt chart data available.\n");
        return;
    }

    printf("\nGantt Chart:\n\n");

    // Print top border
    for (int i = 0; i < chart->count; i++) {
        int width = (chart->entries[i].endTime -
                     chart->entries[i].startTime) * 2;

        if (width < 4)
            width = 4;

        printf("+");
        for (int j = 0; j < width; j++)
            printf("-");
    }
    printf("+\n");

    // Print process IDs
    for (int i = 0; i < chart->count; i++) {
        int width = (chart->entries[i].endTime -
                     chart->entries[i].startTime) * 2;

        if (width < 4)
            width = 4;

        printf("|");
        if (chart->entries[i].processID == -1) {
            int padding = (width - 4) / 2;
            for (int j = 0; j < padding; j++)
                printf(" ");
            printf("IDLE");
            for (int j = 0; j < width - padding - 4; j++)
                printf(" ");
        } else {
            char label[20];
            sprintf(label, "P%d", chart->entries[i].processID);

            int len = strlen(label);
            int padding = (width - len) / 2;

            for (int j = 0; j < padding; j++)
                printf(" ");
            printf("%s", label);
            for (int j = 0; j < width - padding - len; j++)
                printf(" ");
        }
    }
    printf("|\n");

    // Print bottom border
    for (int i = 0; i < chart->count; i++) {
        int width = (chart->entries[i].endTime -
                     chart->entries[i].startTime) * 2;

        if (width < 4)
            width = 4;

        printf("+");
        for (int j = 0; j < width; j++)
            printf("-");
    }
    printf("+\n");

    // Print time markers
    printf("%d", chart->entries[0].startTime);

    for (int i = 0; i < chart->count; i++) {
        int width = (chart->entries[i].endTime -
                     chart->entries[i].startTime) * 2;

        if (width < 4)
            width = 4;

        printf("%*d", width + 1,
               chart->entries[i].endTime);
    }

    printf("\n\n");
}
int main(){

return 0;
}

#include <stdio.h>
#include <stdlib.h>

#include "process.h"
#include "scheduling.h"
#include "queue.h"
#include "resource.h"

#define TIME_QUANTUM 2

// Different scheduling algorithms
typedef enum {
    FCFS,
    SJF,
    PRIORITY,
    ROUND_ROBIN
} Algorithm;

// Stores average metrics for comparison
typedef struct {
    double avgWT;
    double avgTAT;
    double avgRT;
} AlgorithmMetrics;


// Convert linked list into a process array
int loadProcesses(ProcessList *list, Process processes[], int *count)
{
    if (list->size > MAX_PROCESSES)
        return 0;

    *count = 0;

    ProcessNode *temp = list->head;

    while (temp != NULL) {
        processes[*count] = temp->data;
        (*count)++;
        temp = temp->next;
    }

    return 1;
}


// Execute a selected scheduling algorithm
void executeScheduling(
    Algorithm algorithm,
    Process processes[],
    int count,
    GanttChart *chart
)
{
    chart->count = 0;

    switch (algorithm) {

        case FCFS:
            scheduleFCFS(processes, count, chart);
            break;

        case SJF:
            scheduleSJF(processes, count, chart);
            break;

        case PRIORITY:
            schedulePriority(processes, count, chart);
            break;

        case ROUND_ROBIN:
            scheduleRR(processes, count, TIME_QUANTUM, chart);
            break;
    }
}


// Run one algorithm and display its results
AlgorithmMetrics runAndDisplay(
    Algorithm algorithm,
    const char *algorithmName,
    ProcessList *originalList
)
{
    Process processes[MAX_PROCESSES];
    int count = 0;

    AlgorithmMetrics metrics = {0, 0, 0};

    if (!loadProcesses(originalList, processes, &count)) {
        printf("Maximum process limit exceeded.\n");
        return metrics;
    }

    GanttChart chart;

    printf("\n========================================\n");
    printf("%s SCHEDULING\n", algorithmName);
    printf("========================================\n");

    executeScheduling(algorithm, processes, count, &chart);

    displayGanttChart(&chart);

    calculateMetrics(processes, count);

    calculateAverages(
        processes,
        count,
        &metrics.avgWT,
        &metrics.avgTAT,
        &metrics.avgRT
    );

    printf("\nAverage Waiting Time: %.2f", metrics.avgWT);
    printf("\nAverage Turnaround Time: %.2f", metrics.avgTAT);
    printf("\nAverage Response Time: %.2f\n", metrics.avgRT);

    return metrics;
}


// Compare all scheduling algorithms
void compareAllAlgorithms(ProcessList *list)
{
    AlgorithmMetrics results[4];

    results[0] = runAndDisplay(FCFS, "FCFS", list);
    results[1] = runAndDisplay(SJF, "SJF", list);
    results[2] = runAndDisplay(PRIORITY, "PRIORITY", list);
    results[3] = runAndDisplay(ROUND_ROBIN, "ROUND ROBIN", list);

    printf("\n\n========== ALGORITHM COMPARISON ==========\n");

    printf("\n%-15s %-15s %-15s %-15s\n",
           "Algorithm", "Avg WT", "Avg TAT", "Avg RT");

    printf("-------------------------------------------------------------\n");

    const char *names[] = {
        "FCFS",
        "SJF",
        "Priority",
        "Round Robin"
    };

    for (int i = 0; i < 4; i++) {
        printf("%-15s %-15.2f %-15.2f %-15.2f\n",
               names[i],
               results[i].avgWT,
               results[i].avgTAT,
               results[i].avgRT);
    }
}


// Test Resource Management and Banker's Algorithm
void testBankersAlgorithm(void)
{
    ResourceManager rm;

    int processCount = 5;
    int resourceCount = 3;

    initializeResourceManager(&rm, processCount, resourceCount);

    // Allocation matrix
    int allocation[5][3] = {
        {0, 1, 0},
        {2, 0, 0},
        {3, 0, 2},
        {2, 1, 1},
        {0, 0, 2}
    };

    // Maximum resource requirement matrix
    int maximum[5][3] = {
        {7, 5, 3},
        {3, 2, 2},
        {9, 0, 2},
        {2, 2, 2},
        {4, 3, 3}
    };

    // Available resources
    int available[3] = {3, 3, 2};

    // Insert resource data for each process
    for (int i = 0; i < processCount; i++) {

        int allocationRow[3];
        int maximumRow[3];

        for (int j = 0; j < resourceCount; j++) {
            allocationRow[j] = allocation[i][j];
            maximumRow[j] = maximum[i][j];
        }

        if (!setProcessResources(
                &rm, i, i + 1, allocationRow, maximumRow)) {
            printf("Error setting process resource data.\n");
            return;
        }
    }

    setAvailableResources(&rm, available);

    calculateNeed(&rm);

    printf("\n\n========== RESOURCE MANAGEMENT ==========\n");

    displayResourceData(&rm);

    // Check whether the system is in a safe state
    int safeSequence[MAX_PROCESSES];

    if (isSafeState(&rm, safeSequence)) {

        printf("\nSystem is in a SAFE state.\n");

        printf("Safe sequence: ");

        for (int i = 0; i < processCount; i++) {
            printf("P%d", safeSequence[i]);

            if (i < processCount - 1)
                printf(" -> ");
        }

        printf("\n");
    }
    else {
        printf("\nSystem is in an UNSAFE state.\n");
    }
}
// Display Main Menu
void displayMenu()
{
    printf("\n============================================\n");
    printf(" CPU PROCESS & RESOURCE MANAGEMENT SYSTEM\n");
    printf("============================================\n");

    printf("\n1. Add Process");
    printf("\n2. Display Processes");
    printf("\n3. Remove Process");
    printf("\n4. Update Process");
    printf("\n5. CPU Scheduling");
    printf("\n6. Compare Scheduling Algorithms");
    printf("\n7. Resource Management (Banker's Algorithm)");
    printf("\n8. Exit");

    printf("\n\nEnter your choice: ");
}


// Display Scheduling Submenu
void displaySchedulingMenu()
{
    printf("\n============================================\n");
    printf("             CPU SCHEDULING\n");
    printf("============================================\n");

    printf("\n1. First Come First Serve (FCFS)");
    printf("\n2. Shortest Job First (SJF)");
    printf("\n3. Priority Scheduling");
    printf("\n4. Round Robin");
    printf("\n5. Back to Main Menu");

    printf("\n\nEnter your choice: ");
}


void runSelectedScheduling(ProcessList *list)
{
    int choice;
    int quantum;

    displaySchedulingMenu();
    scanf("%d", &choice);

    Process processes[MAX_PROCESSES];
    int count = 0;

    if (!loadProcesses(list, processes, &count)) {
        printf("Maximum process limit exceeded.\n");
        return;
    }

    GanttChart chart;

    switch (choice)
    {
        case 1:
            scheduleFCFS(processes, count, &chart);
            printf("\nFCFS Scheduling\n");
            break;

        case 2:
            scheduleSJF(processes, count, &chart);
            printf("\nSJF Scheduling\n");
            break;

        case 3:
            schedulePriority(processes, count, &chart);
            printf("\nPriority Scheduling\n");
            break;

        case 4:
            printf("Enter Time Quantum: ");
            scanf("%d", &quantum);

            if (quantum <= 0) {
                printf("Invalid time quantum.\n");
                return;
            }

            scheduleRR(processes, count, quantum, &chart);
            printf("\nRound Robin Scheduling\n");
            break;

        case 5:
            return;

        default:
            printf("Invalid choice.\n");
            return;
    }

    displayGanttChart(&chart);

    double avgWT, avgTAT, avgRT;

    calculateMetrics(processes, count);

    calculateAverages(
        processes, count,
        &avgWT, &avgTAT, &avgRT
    );

    printf("\nAverage Waiting Time: %.2f", avgWT);
    printf("\nAverage Turnaround Time: %.2f", avgTAT);
    printf("\nAverage Response Time: %.2f\n", avgRT);
}

// Main function

int main(void)
{
    ProcessList processList;
    initializeProcessList(&processList);

    int choice;
    int id, arrival, burst, priority;

    while (1)
    {
        displayMenu();
        scanf("%d", &choice);

        switch (choice)
        {
            case 1:
                printf("Enter Process ID: ");
                scanf("%d", &id);

                printf("Enter Arrival Time: ");
                scanf("%d", &arrival);

                printf("Enter Burst Time: ");
                scanf("%d", &burst);

                printf("Enter Priority: ");
                scanf("%d", &priority);

                if (arrival < 0 || burst <= 0) {
                    printf("Invalid process details.\n");
                    break;
                }

                addProcess(
                    &processList,
                    createProcess(id, arrival, burst, priority)
                );

                printf("Process added successfully.\n");
                break;

            case 2:
                displayProcesses(&processList);
                break;

            case 3:
                printf("Enter Process ID to remove: ");
                scanf("%d", &id);

                if (removeProcess(&processList, id))
                    printf("Process removed successfully.\n");
                else
                    printf("Process not found.\n");

                break;

            case 4:
                printf("Enter Process ID to update: ");
                scanf("%d", &id);

                printf("Enter new Arrival Time: ");
                scanf("%d", &arrival);

                printf("Enter new Burst Time: ");
                scanf("%d", &burst);

                printf("Enter new Priority: ");
                scanf("%d", &priority);

                if (arrival < 0 || burst <= 0) {
                    printf("Invalid process details.\n");
                    break;
                }

                if (updateProcess(
                    &processList, id, arrival, burst, priority))
                    printf("Process updated successfully.\n");
                else
                    printf("Update failed. Check process ID and state.\n");

                break;

            case 5:
                runSelectedScheduling(&processList);
                break;

            case 6:
                compareAllAlgorithms(&processList);
                break;

            case 7:
                testBankersAlgorithm();
                break;

            case 8:
                freeProcessList(&processList);
                printf("Exiting program. Goodbye!\n");
                return 0;

            default:
                printf("Invalid choice. Try again.\n");
        }
    }
}

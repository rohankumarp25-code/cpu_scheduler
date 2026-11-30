#include "resource.h"
#include <string.h>

void initializeResourceManager(ResourceManager *rm,
                               int processCount,
                               int resourceCount)
{
    if (processCount < 0 || processCount > MAX_PROCESSES ||
        resourceCount < 0 || resourceCount > MAX_RESOURCES)
        return;

    rm->processCount = processCount;
    rm->resourceCount = resourceCount;

    memset(rm->allocation, 0, sizeof(rm->allocation));
    memset(rm->maximum, 0, sizeof(rm->maximum));
    memset(rm->need, 0, sizeof(rm->need));
    memset(rm->available, 0, sizeof(rm->available));
    memset(rm->processIDs, 0, sizeof(rm->processIDs));
}


int setProcessResources(ResourceManager *rm,
                        int index,
                        int processID,
                        int allocation[],
                        int maximum[])
{
    if (index < 0 || index >= rm->processCount)
        return 0;

    for (int j = 0; j < rm->resourceCount; j++)
    {
        if (allocation[j] < 0 ||
            maximum[j] < allocation[j])
            return 0;
    }

    rm->processIDs[index] = processID;

    for (int j = 0; j < rm->resourceCount; j++)
    {
        rm->allocation[index][j] = allocation[j];
        rm->maximum[index][j] = maximum[j];
        rm->need[index][j] = maximum[j] - allocation[j];
    }

    return 1;
}


int setAvailableResources(ResourceManager *rm, int available[])
{
    for (int j = 0; j < rm->resourceCount; j++)
    {
        if (available[j] < 0)
            return 0;
    }

    for (int j = 0; j < rm->resourceCount; j++)
        rm->available[j] = available[j];

    return 1;
}


void calculateNeed(ResourceManager *rm)
{
    for (int i = 0; i < rm->processCount; i++)
    {
        for (int j = 0; j < rm->resourceCount; j++)
        {
            rm->need[i][j] =
                rm->maximum[i][j] - rm->allocation[i][j];
        }
    }
}


int isSafeState(ResourceManager *rm, int safeSequence[])
{
    int work[MAX_RESOURCES];
    int finish[MAX_PROCESSES] = {0};

    int completed = 0;

    // Copy available resources into work
    for (int j = 0; j < rm->resourceCount; j++)
        work[j] = rm->available[j];

    calculateNeed(rm);

    // Find a safe execution sequence
    while (completed < rm->processCount)
    {
        int found = 0;

        for (int i = 0; i < rm->processCount; i++)
        {
            if (finish[i])
                continue;

            int canExecute = 1;

            for (int j = 0; j < rm->resourceCount; j++)
            {
                if (rm->need[i][j] > work[j])
                {
                    canExecute = 0;
                    break;
                }
            }

            if (canExecute)
            {
                for (int j = 0; j < rm->resourceCount; j++)
                    work[j] += rm->allocation[i][j];

                finish[i] = 1;

                safeSequence[completed] = rm->processIDs[i];

                completed++;
                found = 1;
            }
        }

        if (!found)
            return 0;
    }

    return 1;
}


int requestResources(ResourceManager *rm,
                     int processID,
                     int request[])
{
    int index = -1;

    // Find process
    for (int i = 0; i < rm->processCount; i++)
    {
        if (rm->processIDs[i] == processID)
        {
            index = i;
            break;
        }
    }

    if (index == -1)
        return -1;

    // Check request validity
    for (int j = 0; j < rm->resourceCount; j++)
    {
        if (request[j] < 0 ||
            request[j] > rm->need[index][j])
            return -1;

        if (request[j] > rm->available[j])
            return 0;
    }

    // Temporarily allocate resources
    for (int j = 0; j < rm->resourceCount; j++)
    {
        rm->available[j] -= request[j];
        rm->allocation[index][j] += request[j];
        rm->need[index][j] -= request[j];
    }

    int safeSequence[MAX_PROCESSES];

    // Check system safety
    if (isSafeState(rm, safeSequence))
    {
        return 1;
    }

    // Rollback if unsafe
    for (int j = 0; j < rm->resourceCount; j++)
    {
        rm->available[j] += request[j];
        rm->allocation[index][j] -= request[j];
        rm->need[index][j] += request[j];
    }

    return 0;
}


void displayResourceData(ResourceManager *rm)
{
    printf("\n========== RESOURCE ALLOCATION ==========\n");

    printf("\nPID\tAllocation\tMaximum\t\tNeed\n");

    for (int i = 0; i < rm->processCount; i++)
    {
        printf("P%d\t", rm->processIDs[i]);

        for (int j = 0; j < rm->resourceCount; j++)
            printf("%d ", rm->allocation[i][j]);

        printf("\t\t");

        for (int j = 0; j < rm->resourceCount; j++)
            printf("%d ", rm->maximum[i][j]);

        printf("\t\t");

        for (int j = 0; j < rm->resourceCount; j++)
            printf("%d ", rm->need[i][j]);

        printf("\n");
    }

    printf("\nAvailable: ");

    for (int j = 0; j < rm->resourceCount; j++)
        printf("%d ", rm->available[j]);

    printf("\n");
}
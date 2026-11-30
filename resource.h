#ifndef RESOURCE_H
#define RESOURCE_H

#include <stdio.h>
#include "process.h"

typedef struct {
    int processIDs[MAX_PROCESSES];

    int allocation[MAX_PROCESSES][MAX_RESOURCES];
    int maximum[MAX_PROCESSES][MAX_RESOURCES];
    int need[MAX_PROCESSES][MAX_RESOURCES];

    int available[MAX_RESOURCES];

    int processCount;
    int resourceCount;
} ResourceManager;


// Initialization
void initializeResourceManager(ResourceManager *rm,
                               int processCount,
                               int resourceCount);

// Set process allocation and maximum requirements
int setProcessResources(ResourceManager *rm,
                        int index,
                        int processID,
                        int allocation[],
                        int maximum[]);

// Set available resources
int setAvailableResources(ResourceManager *rm, int available[]);

// Calculate Need matrix
void calculateNeed(ResourceManager *rm);

// Banker’s Algorithm: safety check
int isSafeState(ResourceManager *rm, int safeSequence[]);

// Resource request algorithm
int requestResources(ResourceManager *rm,
                     int processID,
                     int request[]);

// Display resource information
void displayResourceData(ResourceManager *rm);

#endif
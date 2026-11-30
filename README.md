# CPU Process and Resource Management Simulator

**Project domain:** Operating Systems\
**Implementation scope documented here:** C backend through Stage 6\
**Core language:** C

> This README documents only the backend implemented through Stage 6. It
> intentionally excludes React, Node.js, Express, REST APIs, frontend
> design and frontend integration.

------------------------------------------------------------------------

## Table of Contents

1.  Project Overview
2.  Problem Statement
3.  Objectives
4.  Scope
5.  Technology and Development Environment
6.  Project Structure
7.  System Design
8.  Process Management Module
9.  Queue Module
10. CPU Scheduling Algorithms
11. Scheduling Metrics
12. Scheduling Algorithm Comparison
13. Resource Management
14. Banker's Algorithm
15. Program Execution Flow
16. Compilation and Execution
17. Testing and Validation
18. Constraints and Assumptions
19. Limitations and Future Enhancements
20. Team Contributions

------------------------------------------------------------------------

## 1. Project Overview

The **CPU Process and Resource Management Simulator** is an Operating
Systems project implemented in C. It demonstrates fundamental concepts
related to process management, CPU scheduling, scheduling performance
evaluation, resource allocation and deadlock avoidance.

The backend is organized into independent C modules. Process information
is maintained using a linked list. Scheduling algorithms operate on
process data and generate Gantt chart entries. A circular queue supports
Round Robin scheduling. The resource-management module implements the
safety check used by Banker's Algorithm.

The project covers six development stages:

1.  Process management using a linked list.
2.  FCFS scheduling.
3.  Non-preemptive SJF and Priority scheduling.
4.  Round Robin scheduling.
5.  Scheduling metrics and comparison of algorithms.
6.  Resource management and Banker's Algorithm.

The program is designed to accept process and resource information,
execute the selected backend operations, and display the resulting
scheduling or resource-safety information in the terminal.

## 2. Problem Statement

Operating Systems use process scheduling to decide which ready process
should receive CPU time. Different scheduling algorithms can produce
different execution orders and performance metrics. Operating Systems
also manage limited resources and must avoid allocations that can lead
to unsafe states.

The problem addressed by this project is to implement and demonstrate
these concepts in a modular C program. The simulator allows process
information to be maintained, multiple CPU scheduling algorithms to be
executed and compared, and resource-allocation states to be checked
using Banker's Algorithm.

## 3. Objectives

The objectives are:

-   Implement process creation and initialization.
-   Maintain processes using a dynamically allocated linked list.
-   Support searching, updating, displaying and removing processes.
-   Implement FCFS CPU scheduling.
-   Implement non-preemptive Shortest Job First scheduling.
-   Implement non-preemptive Priority scheduling.
-   Implement Round Robin scheduling using a circular queue.
-   Generate Gantt chart entries for process execution.
-   Calculate completion, turnaround, waiting and response times.
-   Calculate average scheduling metrics.
-   Compare the four implemented scheduling algorithms using the same
    initial workload.
-   Maintain resource allocation, maximum demand, need and
    available-resource information.
-   Implement Banker's safety algorithm and generate a safe sequence
    when one exists.
-   Organize the code into reusable header and source modules.

## 4. Scope

The backend scope includes:

-   Process management using a linked list.
-   Four CPU scheduling algorithms: FCFS, SJF, Priority and Round Robin.
-   Scheduling metric calculation.
-   Gantt chart data generation and terminal display.
-   Algorithm comparison.
-   Resource matrix management.
-   Banker's safety-state detection.
-   Resource-request validation, if enabled in the final resource
    module.
-   A terminal-based menu for invoking backend operations.

The project does not include frontend, web server, API or database
functionality in this documented stage.

## 5. Technology and Development Environment

  -----------------------------------------------------------------------
  Technology                          Use
  ----------------------------------- -----------------------------------
  C                                   Implementation of process,
                                      scheduling and resource-management
                                      logic

  C standard library                  Input/output, dynamic memory
                                      allocation and utility operations

  Structs and enums                   Represent processes, process
                                      states, queues, Gantt entries and
                                      resource data

  Linked lists                        Maintain the process collection

  Arrays                              Store scheduling working copies and
                                      resource matrices

  Circular queue                      Manage the Round Robin ready queue

  GCC-compatible compiler / Clang     Compile the C source files

  VS Code                             Source-code editing and
                                      terminal-based development

  Git and GitHub                      Version control and team
                                      collaboration
  -----------------------------------------------------------------------

Update compiler and environment details if the final team setup differs.

## 6. Project Structure

The backend is divided into the following files:

``` text
cpu_scheduler/
|
|-- main.c
|
|-- process.h
|-- process.c
|
|-- scheduling.h
|-- scheduling.c
|
|-- queue.h
|-- queue.c
|
|-- resource.h
|-- resource.c
|
|-- simulator
```

### Module responsibilities

  -----------------------------------------------------------------------
  File                                Responsibility
  ----------------------------------- -----------------------------------
  `main.c`                            Initializes modules, invokes
                                      operations and controls the menu

  `process.h`                         Process-related structures,
                                      constants and function declarations

  `process.c`                         Process creation and linked-list
                                      operations

  `scheduling.h`                      Gantt chart structures and
                                      scheduling function declarations

  `scheduling.c`                      FCFS, SJF, Priority, Round Robin
                                      and scheduling metric logic

  `queue.h`                           Queue structure and queue function
                                      declarations

  `queue.c`                           Circular queue operations

  `resource.h`                        Resource-management structure and
                                      function declarations

  `resource.c`                        Resource setup, Need calculation
                                      and Banker's safety/request logic
  -----------------------------------------------------------------------

Each structure should have one authoritative definition in its
corresponding header. Header guards prevent the same header contents
from being processed more than once.

## 7. System Design

### 7.1 Backend Module Architecture

``` text
                    +-------------------+
                    |      main.c       |
                    | Program Controller|
                    +---------+---------+
                              |
          +-------------------+-------------------+
          |                   |                   |
          v                   v                   v
 +----------------+  +------------------+  +----------------+
 | process.c      |  | scheduling.c     |  | resource.c     |
 | Process List   |  | CPU Scheduling    |  | Banker's       |
 | Operations     |  | and Metrics       |  | Algorithm      |
 +----------------+  +--------+---------+  +----------------+
                              |
                              v
                     +------------------+
                     | queue.c          |
                     | Circular Queue   |
                     | for Round Robin  |
                     +------------------+
```

### 7.2 Process Data Flow

1.  The program initializes a process list.
2.  Process records are created using the process-creation function.
3.  Each process is inserted into the linked list.
4.  When scheduling is requested, the process records are copied into a
    bounded array for the scheduling functions.
5.  The selected scheduling algorithm updates the working process
    records and Gantt chart.
6.  Scheduling metrics are calculated.
7.  If the application needs to retain the results in the linked list,
    updated records are copied back by matching process IDs.

Using a fresh working copy for each algorithm ensures that one
algorithm's execution state does not affect another algorithm's
comparison run.

## 8. Process Management Module

The process-management module uses a singly linked list to store process
records.

### 8.1 Process Structure

A process record contains the following categories of information:

  Field              Meaning
  ------------------ --------------------------------------------
  `processID`        Unique identifier for a process
  `arrivalTime`      Time at which the process arrives
  `burstTime`        Total CPU execution time required
  `priority`         Priority value used by Priority scheduling
  `remainingTime`    CPU time still required
  `firstStartTime`   First time the process receives the CPU
  `completionTime`   Time at which the process finishes
  `turnaroundTime`   Total time from arrival to completion
  `waitingTime`      Time spent waiting for CPU service
  `responseTime`     Time from arrival to first execution
  `state`            Current process state

The process-state enumeration represents states such as `NEW`, `READY`,
`RUNNING` and `TERMINATED`.

### 8.2 Linked-List Structures

-   `ProcessNode` stores one process record and a pointer to the next
    node.
-   `ProcessList` stores the head pointer and the current number of
    nodes.

### 8.3 Process Operations

  Function                    Purpose
  --------------------------- -------------------------------------------------
  `initializeProcessList()`   Sets up an empty list
  `createProcess()`           Initializes a process and its scheduling fields
  `addProcess()`              Allocates and inserts a process node
  `displayProcesses()`        Traverses and displays the process list
  `findProcessByID()`         Searches for a process using its ID
  `removeProcess()`           Removes and frees a matching node
  `updateProcess()`           Updates permitted process input fields
  `freeProcessList()`         Frees all nodes and resets the list

The exact function signatures are defined in `process.h`.

### 8.4 Memory Management

The linked-list implementation allocates nodes dynamically. When a node
is removed, its memory is released. When the program exits, the entire
list is traversed and all allocated nodes are freed.

## 9. Queue Module

Round Robin scheduling requires a ready queue. The project uses a
bounded circular queue implemented using an array.

The queue tracks:

-   `front`: index of the next item to remove.
-   `rear`: index where the next item is inserted.
-   `size`: number of stored items.
-   Process IDs stored in the queue array.

Typical operations include:

-   `initializeQueue()`
-   `isQueueEmpty()`
-   `isQueueFull()`
-   `enqueue()`
-   `dequeue()`

A circular queue reuses array positions after items are removed,
avoiding the need to shift all remaining elements after each dequeue.

## 10. CPU Scheduling Algorithms

### 10.1 First Come First Serve (FCFS)

FCFS is a non-preemptive scheduling algorithm. Processes are selected in
increasing order of arrival time. Once a process begins execution, it
runs until its burst time is completed.

General procedure:

1.  Create an ordering of process indices based on arrival time.
2.  Initialize the current time.
3.  If the next process has not arrived, record an idle interval and
    advance the current time.
4.  Record the process's first start time.
5.  Execute the process for its full burst time.
6.  Record completion time and a Gantt chart entry.
7.  Continue until all processes have executed.
8.  Calculate scheduling metrics.

FCFS is simple to implement, but a long process can delay shorter
processes that arrive later.

### 10.2 Shortest Job First (SJF), Non-Preemptive

Non-preemptive SJF selects the arrived process with the smallest burst
time whenever the CPU becomes available.

General procedure:

1.  Identify processes that have arrived and have not completed.
2.  Select the eligible process with the smallest burst time.
3.  If no process is ready, advance time to the next arrival and record
    an idle interval.
4.  Execute the selected process until completion.
5.  Update its completion information and Gantt chart.
6.  Repeat until all processes finish.

The tie-breaking rule must be documented according to the actual
implementation.

### 10.3 Priority Scheduling, Non-Preemptive

Priority scheduling selects an arrived process according to its priority
value. The implementation's priority convention must be stated
explicitly. In the current design discussed for this project, a smaller
numeric priority value represents a higher priority.

General procedure:

1.  Identify arrived and unfinished processes.
2.  Select the eligible process with the highest priority.
3.  If no process is ready, advance time to the next arrival and record
    CPU idle time.
4.  Execute the selected process to completion.
5.  Update the process information and Gantt chart.
6.  Repeat until all processes finish.

Tie-breaking should follow the actual source code.

### 10.4 Round Robin (RR)

Round Robin is a preemptive scheduling algorithm. Each ready process
receives CPU time for at most one time quantum per turn.

General procedure:

1.  Initialize the circular ready queue.
2.  Add processes when they arrive.
3.  Dequeue the process at the front.
4.  Execute it for the smaller of its remaining time and the time
    quantum.
5.  Record the execution interval in the Gantt chart.
6.  Add newly arrived processes according to the implementation's
    queue-order convention.
7.  If the process has remaining work, enqueue it again.
8.  Otherwise, record its completion time.
9.  Repeat until every process completes.

The time quantum must be positive. The exact convention for handling new
arrivals at a quantum boundary should be checked against `scheduling.c`.

## 11. Scheduling Metrics

The simulator calculates performance metrics for each process.

### 11.1 Completion Time

Completion Time (CT) is the time at which a process finishes execution.

### 11.2 Turnaround Time

``` text
Turnaround Time = Completion Time - Arrival Time

TAT = CT - AT
```

### 11.3 Waiting Time

``` text
Waiting Time = Turnaround Time - Burst Time

WT = TAT - BT
```

### 11.4 Response Time

``` text
Response Time = First Start Time - Arrival Time

RT = First Start Time - AT
```

### 11.5 Average Metrics

For `n` processes:

``` text
Average Waiting Time = Sum of Waiting Times / n

Average Turnaround Time = Sum of Turnaround Times / n

Average Response Time = Sum of Response Times / n
```

The implementation should handle an empty process collection without
division by zero. Metrics should be calculated only after valid
first-start and completion times have been established.

## 12. Scheduling Algorithm Comparison

The comparison module evaluates FCFS, SJF, Priority and Round Robin
using equivalent initial process data.

For a fair comparison:

1.  Preserve the original process input.
2.  Create a fresh working copy for each algorithm.
3.  Reset scheduling fields before each run.
4.  Execute the algorithm.
5.  Calculate average waiting, turnaround and response times.
6.  Store the results for the comparison table.

This avoids carrying completion times, remaining times or process states
from one algorithm into another.

The Round Robin comparison must use a documented time quantum.

## 13. Resource Management

The resource-management module represents the resources allocated to
processes and the resources they may still request.

The resource data includes:

-   Process identifiers.
-   Number of processes.
-   Number of resource types.
-   Available resource vector.
-   Allocation matrix.
-   Maximum-demand matrix.
-   Need matrix.
-   Total resources, if maintained in the final structure.

### 13.1 Allocation Matrix

`Allocation[i][j]` represents the number of instances of resource type
`j` currently allocated to process `i`.

### 13.2 Maximum Matrix

`Maximum[i][j]` represents the maximum number of instances of resource
type `j` that process `i` may require.

### 13.3 Need Matrix

The remaining resource requirement is:

``` text
Need[i][j] = Maximum[i][j] - Allocation[i][j]
```

### 13.4 Available Vector

`Available[j]` represents the number of currently available instances of
resource type `j`.

## 14. Banker's Algorithm

Banker's Algorithm is used to determine whether the system can allocate
resources while remaining in a safe state.

### 14.1 Safety Algorithm

1.  Initialize a working vector using the Available vector.
2.  Mark all processes as unfinished.
3.  Find an unfinished process whose Need is less than or equal to the
    working vector for every resource type.
4.  Assume that process completes and releases its allocated resources.
5.  Add its Allocation to the working vector.
6.  Mark the process finished and append its process ID to the safe
    sequence.
7.  Repeat until all processes finish or no eligible process can be
    found.
8.  If all processes can finish, the system is safe. Otherwise, it is
    unsafe.

### 14.2 Safe Sequence

A safe sequence is an ordering of processes in which each process can
obtain its remaining required resources, finish, and release its
allocation for subsequent processes.

### 14.3 Resource Request

The resource-request operation should:

1.  Identify the requesting process.
2.  Check that the request is non-negative.
3.  Check that the request does not exceed the process's remaining Need.
4.  Check that the request does not exceed Available resources.
5.  Tentatively allocate the resources.
6.  Run the safety algorithm.
7.  Keep the allocation if the resulting state is safe.
8.  Roll back the tentative allocation if the resulting state is unsafe.

The exact return codes and validation behaviour should be taken from
`resource.h` and `resource.c`.

## 15. Program Execution Flow

The terminal-based program follows this general flow:

``` text
Start
  |
Initialize Process List
  |
Display Main Menu
  |
Read User Choice
  |
  +--> Add Process
  |
  +--> Display Processes
  |
  +--> Remove Process
  |
  +--> Update Process
  |
  +--> CPU Scheduling
  |       |
  |       +--> FCFS
  |       +--> SJF
  |       +--> Priority
  |       +--> Round Robin
  |
  +--> Compare Algorithms
  |
  +--> Resource Management
  |       |
  |       +--> Configure Resource Data
  |       +--> Calculate Need
  |       +--> Check Safe State
  |       +--> Display Safe Sequence
  |
  +--> Exit
          |
       Free Memory
          |
         End
```

## 16. Compilation and Execution

From the project root, compile the C modules:

``` bash
gcc -std=c11 -Wall -Wextra main.c process.c scheduling.c queue.c resource.c -o simulator
```

Run the program:

``` bash
./simulator
```

On macOS, the installed Clang compiler can also be used where
appropriate:

``` bash
clang -std=c11 -Wall -Wextra main.c process.c scheduling.c queue.c resource.c -o simulator
```

The build command assumes all listed source files are present and that
the function declarations and definitions match.

## 17. Testing and Validation

Testing should cover process operations, scheduling behaviour and
resource-safety checks.

### 17.1 FCFS Regression Test

Use this process set:

  Process     Arrival Time   Burst Time   Priority
  --------- -------------- ------------ ----------
  P1                     0            5          2
  P2                     1            3          1
  P3                     2            8          3

Expected FCFS execution:

  Process     Start Time   Completion Time
  --------- ------------ -----------------
  P1                   0                 5
  P2                   5                 8
  P3                   8                16

Expected metrics:

  Process     CT   TAT   WT   RT
  --------- ---- ----- ---- ----
  P1           5     5    0    0
  P2           8     7    4    4
  P3          16    14    6    6

Expected averages:

-   Average Waiting Time: 3.33
-   Average Turnaround Time: 8.67
-   Average Response Time: 3.33

These values provide a regression check for the FCFS implementation.

### 17.2 Additional Process Tests

-   Add a valid process.
-   Attempt to add a duplicate ID if uniqueness is enforced.
-   Search for an existing process.
-   Search for a missing process.
-   Update a process in an allowed state.
-   Attempt to update a process in a disallowed state.
-   Remove the head, middle and final node.
-   Display an empty list.
-   Free an empty and a populated list.

### 17.3 Additional Scheduling Tests

-   Processes with identical arrival times.
-   Processes arriving at different times.
-   CPU idle intervals.
-   Equal burst times.
-   Priority ties.
-   Different Round Robin time quantum values.
-   A single process.
-   An empty process list.
-   Maximum supported process count.
-   Gantt chart capacity limits.

### 17.4 Banker's Algorithm Tests

-   A known safe resource state.
-   An unsafe resource state.
-   A request exceeding the process's Need.
-   A request exceeding Available resources.
-   A request that would make the state unsafe.
-   Negative resource input.
-   Unknown process ID.

Only report a test as passed after running it and checking its actual
output.

## 18. Constraints and Assumptions

The project headers define limits such as:

``` c
#define MAX_PROCESSES 100
#define MAX_RESOURCES 10
```

The actual constants in the repository are authoritative.

Other constraints to validate:

-   Process IDs should be unique if algorithms use IDs to find queue
    entries.
-   Arrival times should be non-negative.
-   Burst times should be positive.
-   Round Robin time quantum should be positive.
-   Resource values should be non-negative.
-   Maximum demand should not be less than current allocation.
-   Gantt chart capacity must not be exceeded.
-   Priority-number convention and tie-breaking rules must be
    documented.
-   Empty inputs must be handled safely.

## 19. Limitations and Future Enhancements

Potential future enhancements include:

-   Preemptive SJF / Shortest Remaining Time First.
-   Preemptive Priority Scheduling.
-   Multilevel Queue Scheduling.
-   Multilevel Feedback Queue Scheduling.
-   More extensive automated tests.
-   Persistent storage of process and resource scenarios.
-   More advanced visualization of execution timelines.
-   Configurable process and resource limits.
-   Exporting simulation results.

These are future possibilities and should not be described as completed
features unless they have been implemented.

## 20. Team Contributions

  Team Member         Contribution
  ------------------- ----------------------------------
  \[Team Member 1\]   \[Insert verified contribution\]
  \[Team Member 2\]   \[Insert verified contribution\]
  \[Team Member 3\]   \[Insert verified contribution\]

Replace placeholders with the actual names and work performed by each
member.

------------------------------------------------------------------------

## Academic Submission Checklist

Before submitting:

-   Verify every description against the final C source code.
-   Confirm the priority convention and tie-breaking rules.
-   Confirm the Round Robin time quantum and queue-order convention.
-   Add actual terminal screenshots.
-   Include actual test outputs.
-   Add the institution's required cover and certificate pages.
-   Add course, faculty and team details.
-   Include references if required by the faculty.
-   Do not claim features or tests that have not been completed.

**Project title:** CPU Process and Resource Management Simulator\
**Project scope:** Backend implementation through Stage 6\
**Implementation language:** C\
**Domain:** Operating Systems

#include <ctype.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#include "../process.h"
#include "../queue.h"
#include "../resource.h"
#include "../scheduling.h"

/* ---- Lightweight JSON Value / Parser ---- */

typedef enum {
    JSON_NULL,
    JSON_BOOL,
    JSON_NUMBER,
    JSON_STRING,
    JSON_ARRAY,
    JSON_OBJECT
} JsonType;

typedef struct JsonValue JsonValue;

typedef struct {
    char *key;
    JsonValue *value;
} JsonPair;

struct JsonValue {
    JsonType type;
    union {
        int boolVal;
        double numVal;
        char *strVal;
        struct {
            JsonValue **items;
            int count;
        } arr;
        struct {
            JsonPair *pairs;
            int count;
        } obj;
    } u;
};

typedef struct {
    const char *src;
    size_t pos;
} JsonParser;

static void skipWhitespace(JsonParser *p) {
    while (p->src[p->pos] && isspace((unsigned char)p->src[p->pos])) {
        p->pos++;
    }
}

static JsonValue *allocJson(JsonType type) {
    JsonValue *v = (JsonValue *)calloc(1, sizeof(JsonValue));
    if (v) v->type = type;
    return v;
}

static void freeJson(JsonValue *v) {
    if (!v) return;
    switch (v->type) {
        case JSON_STRING:
            free(v->u.strVal);
            break;
        case JSON_ARRAY:
            for (int i = 0; i < v->u.arr.count; i++) freeJson(v->u.arr.items[i]);
            free(v->u.arr.items);
            break;
        case JSON_OBJECT:
            for (int i = 0; i < v->u.obj.count; i++) {
                free(v->u.obj.pairs[i].key);
                freeJson(v->u.obj.pairs[i].value);
            }
            free(v->u.obj.pairs);
            break;
        default:
            break;
    }
    free(v);
}

static JsonValue *parseValue(JsonParser *p);

static char *parseStringRaw(JsonParser *p) {
    skipWhitespace(p);
    if (p->src[p->pos] != '"') return NULL;
    p->pos++;

    size_t cap = 64;
    size_t len = 0;
    char *buf = (char *)malloc(cap);
    if (!buf) return NULL;

    while (p->src[p->pos] && p->src[p->pos] != '"') {
        char c = p->src[p->pos++];
        if (c == '\\' && p->src[p->pos]) {
            char esc = p->src[p->pos++];
            switch (esc) {
                case '"': c = '"'; break;
                case '\\': c = '\\'; break;
                case '/': c = '/'; break;
                case 'b': c = '\b'; break;
                case 'f': c = '\f'; break;
                case 'n': c = '\n'; break;
                case 'r': c = '\r'; break;
                case 't': c = '\t'; break;
                default: c = esc; break;
            }
        }
        if (len + 2 >= cap) {
            cap *= 2;
            char *next = (char *)realloc(buf, cap);
            if (!next) {
                free(buf);
                return NULL;
            }
            buf = next;
        }
        buf[len++] = c;
    }
    if (p->src[p->pos] != '"') {
        free(buf);
        return NULL;
    }
    p->pos++;
    buf[len] = '\0';
    return buf;
}

static JsonValue *parseNumber(JsonParser *p) {
    skipWhitespace(p);
    const char *start = p->src + p->pos;
    char *end = NULL;
    double val = strtod(start, &end);
    if (end == start) return NULL;
    p->pos = (size_t)(end - p->src);
    JsonValue *v = allocJson(JSON_NUMBER);
    if (v) v->u.numVal = val;
    return v;
}

static JsonValue *parseArray(JsonParser *p) {
    p->pos++; /* skip '[' */
    JsonValue *arr = allocJson(JSON_ARRAY);
    if (!arr) return NULL;

    skipWhitespace(p);
    if (p->src[p->pos] == ']') {
        p->pos++;
        return arr;
    }

    while (1) {
        JsonValue *item = parseValue(p);
        if (!item) {
            freeJson(arr);
            return NULL;
        }
        JsonValue **items = (JsonValue **)realloc(
            arr->u.arr.items, (size_t)(arr->u.arr.count + 1) * sizeof(JsonValue *)
        );
        if (!items) {
            freeJson(item);
            freeJson(arr);
            return NULL;
        }
        arr->u.arr.items = items;
        arr->u.arr.items[arr->u.arr.count++] = item;

        skipWhitespace(p);
        if (p->src[p->pos] == ',') {
            p->pos++;
        } else if (p->src[p->pos] == ']') {
            p->pos++;
            break;
        } else {
            freeJson(arr);
            return NULL;
        }
    }
    return arr;
}

static JsonValue *parseObject(JsonParser *p) {
    p->pos++; /* skip '{' */
    JsonValue *obj = allocJson(JSON_OBJECT);
    if (!obj) return NULL;

    skipWhitespace(p);
    if (p->src[p->pos] == '}') {
        p->pos++;
        return obj;
    }

    while (1) {
        char *key = parseStringRaw(p);
        if (!key) {
            freeJson(obj);
            return NULL;
        }
        skipWhitespace(p);
        if (p->src[p->pos] != ':') {
            free(key);
            freeJson(obj);
            return NULL;
        }
        p->pos++;

        JsonValue *val = parseValue(p);
        if (!val) {
            free(key);
            freeJson(obj);
            return NULL;
        }

        JsonPair *pairs = (JsonPair *)realloc(
            obj->u.obj.pairs, (size_t)(obj->u.obj.count + 1) * sizeof(JsonPair)
        );
        if (!pairs) {
            free(key);
            freeJson(val);
            freeJson(obj);
            return NULL;
        }
        obj->u.obj.pairs = pairs;
        obj->u.obj.pairs[obj->u.obj.count].key = key;
        obj->u.obj.pairs[obj->u.obj.count].value = val;
        obj->u.obj.count++;

        skipWhitespace(p);
        if (p->src[p->pos] == ',') {
            p->pos++;
        } else if (p->src[p->pos] == '}') {
            p->pos++;
            break;
        } else {
            freeJson(obj);
            return NULL;
        }
    }
    return obj;
}

static JsonValue *parseValue(JsonParser *p) {
    skipWhitespace(p);
    char c = p->src[p->pos];
    if (!c) return NULL;
    if (c == '{') return parseObject(p);
    if (c == '[') return parseArray(p);
    if (c == '"') {
        char *s = parseStringRaw(p);
        if (!s) return NULL;
        JsonValue *v = allocJson(JSON_STRING);
        if (!v) {
            free(s);
            return NULL;
        }
        v->u.strVal = s;
        return v;
    }
    if (strncmp(p->src + p->pos, "true", 4) == 0) {
        p->pos += 4;
        JsonValue *v = allocJson(JSON_BOOL);
        if (v) v->u.boolVal = 1;
        return v;
    }
    if (strncmp(p->src + p->pos, "false", 5) == 0) {
        p->pos += 5;
        JsonValue *v = allocJson(JSON_BOOL);
        if (v) v->u.boolVal = 0;
        return v;
    }
    if (strncmp(p->src + p->pos, "null", 4) == 0) {
        p->pos += 4;
        return allocJson(JSON_NULL);
    }
    if (c == '-' || isdigit((unsigned char)c)) {
        return parseNumber(p);
    }
    return NULL;
}

static JsonValue *objGet(const JsonValue *obj, const char *key) {
    if (!obj || obj->type != JSON_OBJECT) return NULL;
    for (int i = 0; i < obj->u.obj.count; i++) {
        if (strcmp(obj->u.obj.pairs[i].key, key) == 0) {
            return obj->u.obj.pairs[i].value;
        }
    }
    return NULL;
}

static int getInt(const JsonValue *v, int *out) {
    if (!v || v->type != JSON_NUMBER) return 0;
    *out = (int)v->u.numVal;
    return 1;
}

static const char *getStr(const JsonValue *v) {
    if (!v || v->type != JSON_STRING) return NULL;
    return v->u.strVal;
}

/* ---- JSON Output Helpers ---- */

static void printJsonError(const char *msg) {
    printf("{\"ok\":false,\"error\":\"");
    for (const char *c = msg; *c; c++) {
        if (*c == '"' || *c == '\\') putchar('\\');
        putchar(*c);
    }
    printf("\"}\n");
}

static const char *stateToString(enum ProcessState st) {
    switch (st) {
        case NEW: return "NEW";
        case READY: return "READY";
        case RUNNING: return "RUNNING";
        case TERMINATED: return "TERMINATED";
        default: return "NEW";
    }
}

static int loadListFromJson(const JsonValue *arr, ProcessList *list, char *errBuf, size_t errCap) {
    initializeProcessList(list);
    if (!arr) return 1;
    if (arr->type != JSON_ARRAY) {
        snprintf(errBuf, errCap, "processes must be a JSON array.");
        return 0;
    }
    if (arr->u.arr.count > MAX_PROCESSES) {
        snprintf(errBuf, errCap, "Maximum process limit (%d) exceeded.", MAX_PROCESSES);
        return 0;
    }
    for (int i = 0; i < arr->u.arr.count; i++) {
        const JsonValue *item = arr->u.arr.items[i];
        int id, arrival, burst, priority;
        if (!getInt(objGet(item, "processID"), &id) ||
            !getInt(objGet(item, "arrivalTime"), &arrival) ||
            !getInt(objGet(item, "burstTime"), &burst) ||
            !getInt(objGet(item, "priority"), &priority)) {
            snprintf(errBuf, errCap, "Each process must have integer processID, arrivalTime, burstTime, priority.");
            return 0;
        }
        if (id <= 0 || arrival < 0 || burst <= 0 || priority < 0) {
            snprintf(errBuf, errCap, "Invalid process fields: processID > 0, arrivalTime >= 0, burstTime > 0, priority >= 0.");
            return 0;
        }
        /* Check duplicates safely without calling findProcessByID on empty list */
        ProcessNode *cur = list->head;
        while (cur) {
            if (cur->data.processID == id) {
                snprintf(errBuf, errCap, "Duplicate processID %d.", id);
                return 0;
            }
            cur = cur->next;
        }
        addProcess(list, createProcess(id, arrival, burst, priority));
    }
    return 1;
}

static int listContainsID(ProcessList *list, int processID) {
    ProcessNode *cur = list->head;
    while (cur) {
        if (cur->data.processID == processID) return 1;
        cur = cur->next;
    }
    return 0;
}

static void printProcessListJson(ProcessList *list) {
    printf("{\"ok\":true,\"processes\":[");
    ProcessNode *cur = list->head;
    int first = 1;
    while (cur) {
        if (!first) putchar(',');
        first = 0;
        printf(
            "{\"processID\":%d,\"arrivalTime\":%d,\"burstTime\":%d,\"priority\":%d,\"state\":\"%s\"}",
            cur->data.processID,
            cur->data.arrivalTime,
            cur->data.burstTime,
            cur->data.priority,
            stateToString(cur->data.state)
        );
        cur = cur->next;
    }
    printf("]}\n");
}

static int listToArray(ProcessList *list, Process arr[]) {
    int count = 0;
    ProcessNode *cur = list->head;
    while (cur && count < MAX_PROCESSES) {
        arr[count++] = cur->data;
        cur = cur->next;
    }
    return count;
}

static void computeChartSummary(const GanttChart *chart, int *totalDuration, double *cpuUtil, int *contextSwitches) {
    if (chart->count <= 0) {
        *totalDuration = 0;
        *cpuUtil = 0.0;
        *contextSwitches = 0;
        return;
    }
    int endT = chart->entries[chart->count - 1].endTime;
    int busy = 0;
    int switches = 0;
    int lastPid = -999;

    for (int i = 0; i < chart->count; i++) {
        int dur = chart->entries[i].endTime - chart->entries[i].startTime;
        if (chart->entries[i].processID != -1) {
            busy += dur;
            if (lastPid != -999 && lastPid != chart->entries[i].processID) {
                switches++;
            }
            lastPid = chart->entries[i].processID;
        }
    }
    *totalDuration = endT;
    *cpuUtil = endT > 0 ? ((double)busy / (double)endT) * 100.0 : 0.0;
    *contextSwitches = switches;
}

static void printScheduleResultBody(
    const char *algorithm,
    int hasQuantum,
    int quantum,
    Process procs[],
    int count,
    const GanttChart *chart
) {
    double avgWT = 0, avgTAT = 0, avgRT = 0;
    calculateAverages(procs, count, &avgWT, &avgTAT, &avgRT);

    int totalDuration = 0, contextSwitches = 0;
    double cpuUtil = 0.0;
    computeChartSummary(chart, &totalDuration, &cpuUtil, &contextSwitches);

    printf("\"algorithm\":\"%s\",", algorithm);
    if (hasQuantum) {
        printf("\"timeQuantum\":%d,", quantum);
    } else {
        printf("\"timeQuantum\":null,");
    }

    printf("\"gantt\":[");
    for (int i = 0; i < chart->count; i++) {
        if (i > 0) putchar(',');
        int pid = chart->entries[i].processID;
        printf(
            "{\"processID\":%d,\"startTime\":%d,\"endTime\":%d,\"isIdle\":%s}",
            pid,
            chart->entries[i].startTime,
            chart->entries[i].endTime,
            pid == -1 ? "true" : "false"
        );
    }
    printf("],");

    printf("\"metrics\":[");
    for (int i = 0; i < count; i++) {
        if (i > 0) putchar(',');
        printf(
            "{\"processID\":%d,\"arrivalTime\":%d,\"burstTime\":%d,\"priority\":%d,"
            "\"firstStartTime\":%d,\"completionTime\":%d,\"turnaroundTime\":%d,"
            "\"waitingTime\":%d,\"responseTime\":%d,\"state\":\"%s\"}",
            procs[i].processID,
            procs[i].arrivalTime,
            procs[i].burstTime,
            procs[i].priority,
            procs[i].firstStartTime,
            procs[i].completionTime,
            procs[i].turnaroundTime,
            procs[i].waitingTime,
            procs[i].responseTime,
            stateToString(procs[i].state)
        );
    }
    printf("],");

    printf(
        "\"averages\":{\"avgWaitingTime\":%.4f,\"avgTurnaroundTime\":%.4f,\"avgResponseTime\":%.4f,"
        "\"totalDuration\":%d,\"cpuUtilization\":%.2f,\"contextSwitches\":%d}",
        avgWT, avgTAT, avgRT, totalDuration, cpuUtil, contextSwitches
    );
}

/* ---- Action Handlers ---- */

static int handleProcessAdd(const JsonValue *root) {
    ProcessList list;
    char err[256];
    if (!loadListFromJson(objGet(root, "processes"), &list, err, sizeof(err))) {
        printJsonError(err);
        return 1;
    }
    if (list.size >= MAX_PROCESSES) {
        printJsonError("Maximum process limit reached.");
        return 1;
    }
    const JsonValue *pObj = objGet(root, "process");
    int id, arrival, burst, priority;
    if (!getInt(objGet(pObj, "processID"), &id) ||
        !getInt(objGet(pObj, "arrivalTime"), &arrival) ||
        !getInt(objGet(pObj, "burstTime"), &burst) ||
        !getInt(objGet(pObj, "priority"), &priority)) {
        printJsonError("Invalid process payload. Provide integer processID, arrivalTime, burstTime, priority.");
        return 1;
    }
    if (id <= 0 || arrival < 0 || burst <= 0 || priority < 0) {
        printJsonError("Invalid values: processID > 0, arrivalTime >= 0, burstTime > 0, priority >= 0.");
        return 1;
    }
    if (listContainsID(&list, id)) {
        printJsonError("A process with this Process ID already exists.");
        return 1;
    }
    addProcess(&list, createProcess(id, arrival, burst, priority));
    printProcessListJson(&list);
    return 0;
}

static int handleProcessUpdate(const JsonValue *root) {
    ProcessList list;
    char err[256];
    if (!loadListFromJson(objGet(root, "processes"), &list, err, sizeof(err))) {
        printJsonError(err);
        return 1;
    }
    const JsonValue *pObj = objGet(root, "process");
    int id, arrival, burst, priority;
    if (!getInt(objGet(pObj, "processID"), &id) ||
        !getInt(objGet(pObj, "arrivalTime"), &arrival) ||
        !getInt(objGet(pObj, "burstTime"), &burst) ||
        !getInt(objGet(pObj, "priority"), &priority)) {
        printJsonError("Invalid process payload.");
        return 1;
    }
    if (id <= 0 || arrival < 0 || burst <= 0 || priority < 0) {
        printJsonError("Invalid values: processID > 0, arrivalTime >= 0, burstTime > 0, priority >= 0.");
        return 1;
    }
    if (!listContainsID(&list, id)) {
        printJsonError("Process not found.");
        return 1;
    }
    if (!updateProcess(&list, id, arrival, burst, priority)) {
        printJsonError("Unable to update process.");
        return 1;
    }
    printProcessListJson(&list);
    return 0;
}

static int handleProcessDelete(const JsonValue *root) {
    ProcessList list;
    char err[256];
    if (!loadListFromJson(objGet(root, "processes"), &list, err, sizeof(err))) {
        printJsonError(err);
        return 1;
    }
    int id;
    if (!getInt(objGet(root, "processID"), &id) || id <= 0) {
        printJsonError("Invalid processID.");
        return 1;
    }
    if (!listContainsID(&list, id)) {
        printJsonError("Process not found.");
        return 1;
    }
    if (!removeProcess(&list, id)) {
        printJsonError("Failed to remove process.");
        return 1;
    }
    printProcessListJson(&list);
    return 0;
}

static int handleSchedule(const JsonValue *root) {
    const char *algo = getStr(objGet(root, "algorithm"));
    if (!algo) {
        printJsonError("Missing scheduling algorithm.");
        return 1;
    }

    ProcessList list;
    char err[256];
    if (!loadListFromJson(objGet(root, "processes"), &list, err, sizeof(err))) {
        printJsonError(err);
        return 1;
    }
    if (list.size <= 0) {
        printJsonError("Process list is empty. Add at least one process before scheduling.");
        return 1;
    }

    Process procs[MAX_PROCESSES];
    int count = listToArray(&list, procs);
    GanttChart chart;
    chart.count = 0;

    int quantum = 2;
    int hasQuantum = 0;

    if (strcmp(algo, "FCFS") == 0) {
        scheduleFCFS(procs, count, &chart);
    } else if (strcmp(algo, "SJF") == 0) {
        scheduleSJF(procs, count, &chart);
    } else if (strcmp(algo, "PRIORITY") == 0) {
        schedulePriority(procs, count, &chart);
    } else if (strcmp(algo, "RR") == 0) {
        if (!getInt(objGet(root, "timeQuantum"), &quantum) || quantum <= 0) {
            printJsonError("Time quantum must be a positive integer for Round Robin.");
            return 1;
        }
        hasQuantum = 1;
        scheduleRR(procs, count, quantum, &chart);
    } else {
        printJsonError("Unsupported algorithm. Use FCFS, SJF, PRIORITY, or RR.");
        return 1;
    }

    printf("{\"ok\":true,");
    printScheduleResultBody(algo, hasQuantum, quantum, procs, count, &chart);
    printf("}\n");
    return 0;
}

static int handleCompare(const JsonValue *root) {
    ProcessList list;
    char err[256];
    if (!loadListFromJson(objGet(root, "processes"), &list, err, sizeof(err))) {
        printJsonError(err);
        return 1;
    }
    if (list.size <= 0) {
        printJsonError("Process list is empty. Add at least one process to compare algorithms.");
        return 1;
    }

    int quantum = 2;
    const JsonValue *qVal = objGet(root, "timeQuantum");
    if (qVal && !getInt(qVal, &quantum)) {
        printJsonError("timeQuantum must be an integer.");
        return 1;
    }
    if (quantum <= 0) {
        printJsonError("Time quantum must be greater than 0.");
        return 1;
    }

    const char *algos[4] = {"FCFS", "SJF", "PRIORITY", "RR"};
    printf("{\"ok\":true,\"timeQuantum\":%d,\"results\":[", quantum);
    for (int i = 0; i < 4; i++) {
        Process procs[MAX_PROCESSES];
        int count = listToArray(&list, procs);
        GanttChart chart;
        chart.count = 0;

        if (i == 0) scheduleFCFS(procs, count, &chart);
        else if (i == 1) scheduleSJF(procs, count, &chart);
        else if (i == 2) schedulePriority(procs, count, &chart);
        else scheduleRR(procs, count, quantum, &chart);

        if (i > 0) putchar(',');
        putchar('{');
        printScheduleResultBody(algos[i], i == 3, quantum, procs, count, &chart);
        putchar('}');
    }
    printf("]}\n");
    return 0;
}

static int loadResourceManagerFromJson(const JsonValue *root, ResourceManager *rm, char *errBuf, size_t errCap) {
    int pCount = 0, rCount = 0;
    if (!getInt(objGet(root, "processCount"), &pCount) ||
        !getInt(objGet(root, "resourceCount"), &rCount)) {
        snprintf(errBuf, errCap, "processCount and resourceCount are required.");
        return 0;
    }
    if (pCount <= 0 || pCount > MAX_PROCESSES || rCount <= 0 || rCount > MAX_RESOURCES) {
        snprintf(errBuf, errCap, "processCount must be 1..%d and resourceCount must be 1..%d.", MAX_PROCESSES, MAX_RESOURCES);
        return 0;
    }

    const JsonValue *allocArr = objGet(root, "allocation");
    const JsonValue *maxArr = objGet(root, "maximum");
    const JsonValue *availArr = objGet(root, "available");
    const JsonValue *pidArr = objGet(root, "processIDs");

    if (!allocArr || allocArr->type != JSON_ARRAY || allocArr->u.arr.count != pCount ||
        !maxArr || maxArr->type != JSON_ARRAY || maxArr->u.arr.count != pCount ||
        !availArr || availArr->type != JSON_ARRAY || availArr->u.arr.count != rCount) {
        snprintf(errBuf, errCap, "Matrix dimensions do not match processCount and resourceCount.");
        return 0;
    }

    initializeResourceManager(rm, pCount, rCount);

    for (int i = 0; i < pCount; i++) {
        const JsonValue *aRow = allocArr->u.arr.items[i];
        const JsonValue *mRow = maxArr->u.arr.items[i];
        if (!aRow || aRow->type != JSON_ARRAY || aRow->u.arr.count != rCount ||
            !mRow || mRow->type != JSON_ARRAY || mRow->u.arr.count != rCount) {
            snprintf(errBuf, errCap, "Each matrix row must have %d entries.", rCount);
            return 0;
        }
        int allocVec[MAX_RESOURCES];
        int maxVec[MAX_RESOURCES];
        for (int j = 0; j < rCount; j++) {
            if (!getInt(aRow->u.arr.items[j], &allocVec[j]) ||
                !getInt(mRow->u.arr.items[j], &maxVec[j])) {
                snprintf(errBuf, errCap, "Matrix entries must be integers.");
                return 0;
            }
        }
        int pid = i;
        if (pidArr && pidArr->type == JSON_ARRAY && i < pidArr->u.arr.count) {
            getInt(pidArr->u.arr.items[i], &pid);
        }
        if (!setProcessResources(rm, i, pid, allocVec, maxVec)) {
            snprintf(errBuf, errCap, "Invalid resource row at index %d: values must be >= 0 and Allocation <= Maximum.", i);
            return 0;
        }
    }

    int availVec[MAX_RESOURCES];
    for (int j = 0; j < rCount; j++) {
        if (!getInt(availArr->u.arr.items[j], &availVec[j])) {
            snprintf(errBuf, errCap, "Available entries must be integers.");
            return 0;
        }
    }
    if (!setAvailableResources(rm, availVec)) {
        snprintf(errBuf, errCap, "Available resource values must be >= 0.");
        return 0;
    }

    calculateNeed(rm);
    return 1;
}

static void printResourceManagerJson(const ResourceManager *rm, int isSafe, const int safeSeq[], const char *requestStatus) {
    printf("{\"ok\":true,\"processCount\":%d,\"resourceCount\":%d,", rm->processCount, rm->resourceCount);

    printf("\"processIDs\":[");
    for (int i = 0; i < rm->processCount; i++) {
        if (i > 0) putchar(',');
        printf("%d", rm->processIDs[i]);
    }
    printf("],");

    printf("\"allocation\":[");
    for (int i = 0; i < rm->processCount; i++) {
        if (i > 0) putchar(',');
        putchar('[');
        for (int j = 0; j < rm->resourceCount; j++) {
            if (j > 0) putchar(',');
            printf("%d", rm->allocation[i][j]);
        }
        putchar(']');
    }
    printf("],");

    printf("\"maximum\":[");
    for (int i = 0; i < rm->processCount; i++) {
        if (i > 0) putchar(',');
        putchar('[');
        for (int j = 0; j < rm->resourceCount; j++) {
            if (j > 0) putchar(',');
            printf("%d", rm->maximum[i][j]);
        }
        putchar(']');
    }
    printf("],");

    printf("\"need\":[");
    for (int i = 0; i < rm->processCount; i++) {
        if (i > 0) putchar(',');
        putchar('[');
        for (int j = 0; j < rm->resourceCount; j++) {
            if (j > 0) putchar(',');
            printf("%d", rm->need[i][j]);
        }
        putchar(']');
    }
    printf("],");

    printf("\"available\":[");
    for (int j = 0; j < rm->resourceCount; j++) {
        if (j > 0) putchar(',');
        printf("%d", rm->available[j]);
    }
    printf("],");

    printf("\"isSafe\":%s,\"safeSequence\":[", isSafe ? "true" : "false");
    if (isSafe) {
        for (int i = 0; i < rm->processCount; i++) {
            if (i > 0) putchar(',');
            printf("%d", safeSeq[i]);
        }
    }
    printf("]");
    if (requestStatus) {
        printf(",\"requestStatus\":\"%s\"", requestStatus);
    }
    printf("}\n");
}

static int handleBankersCheck(const JsonValue *root) {
    ResourceManager rm;
    char err[256];
    if (!loadResourceManagerFromJson(root, &rm, err, sizeof(err))) {
        printJsonError(err);
        return 1;
    }
    int safeSeq[MAX_PROCESSES];
    int safe = isSafeState(&rm, safeSeq);
    printResourceManagerJson(&rm, safe, safeSeq, NULL);
    return 0;
}

static int handleBankersRequest(const JsonValue *root) {
    ResourceManager rm;
    char err[256];
    if (!loadResourceManagerFromJson(root, &rm, err, sizeof(err))) {
        printJsonError(err);
        return 1;
    }

    int pid = -1;
    if (!getInt(objGet(root, "requestProcessID"), &pid)) {
        printJsonError("requestProcessID is required.");
        return 1;
    }

    const JsonValue *reqArr = objGet(root, "request");
    if (!reqArr || reqArr->type != JSON_ARRAY || reqArr->u.arr.count != rm.resourceCount) {
        printJsonError("request must be an array matching resourceCount.");
        return 1;
    }

    int reqVec[MAX_RESOURCES];
    for (int j = 0; j < rm.resourceCount; j++) {
        if (!getInt(reqArr->u.arr.items[j], &reqVec[j]) || reqVec[j] < 0) {
            printJsonError("Request values must be non-negative integers.");
            return 1;
        }
    }

    int res = requestResources(&rm, pid, reqVec);
    if (res == -1) {
        printJsonError("Invalid resource request: process not found or request exceeds process Need.");
        return 1;
    }

    int safeSeq[MAX_PROCESSES];
    int safe = isSafeState(&rm, safeSeq);
    printResourceManagerJson(&rm, safe, safeSeq, res == 1 ? "GRANTED" : "DENIED_UNSAFE_OR_UNAVAILABLE");
    return 0;
}

/* ---- Entry Point ---- */

static char *readStdinAll(void) {
    size_t cap = 4096;
    size_t len = 0;
    char *buf = (char *)malloc(cap);
    if (!buf) return NULL;
    size_t n;
    while ((n = fread(buf + len, 1, cap - len - 1, stdin)) > 0) {
        len += n;
        if (cap - len - 1 == 0) {
            cap *= 2;
            char *next = (char *)realloc(buf, cap);
            if (!next) {
                free(buf);
                return NULL;
            }
            buf = next;
        }
    }
    buf[len] = '\0';
    return buf;
}

int main(void) {
    char *input = readStdinAll();
    if (!input || !*input) {
        free(input);
        printJsonError("Empty JSON input.");
        return 1;
    }

    JsonParser parser = {input, 0};
    JsonValue *root = parseValue(&parser);
    if (!root || root->type != JSON_OBJECT) {
        freeJson(root);
        free(input);
        printJsonError("Malformed JSON input.");
        return 1;
    }

    const char *action = getStr(objGet(root, "action"));
    if (!action) {
        freeJson(root);
        free(input);
        printJsonError("Missing 'action' field.");
        return 1;
    }

    int rc = 0;
    if (strcmp(action, "process_add") == 0) rc = handleProcessAdd(root);
    else if (strcmp(action, "process_update") == 0) rc = handleProcessUpdate(root);
    else if (strcmp(action, "process_delete") == 0) rc = handleProcessDelete(root);
    else if (strcmp(action, "schedule") == 0) rc = handleSchedule(root);
    else if (strcmp(action, "compare") == 0) rc = handleCompare(root);
    else if (strcmp(action, "bankers_check") == 0) rc = handleBankersCheck(root);
    else if (strcmp(action, "bankers_request") == 0) rc = handleBankersRequest(root);
    else {
        printJsonError("Unknown action.");
        rc = 1;
    }

    freeJson(root);
    free(input);
    return rc;
}

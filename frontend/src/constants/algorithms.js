export const ALGORITHMS = [
  {
    id: 'FCFS',
    name: 'FCFS',
    fullName: 'First-Come, First-Served',
    description: 'Non-preemptive execution in strict arrival order.',
  },
  {
    id: 'SJF',
    name: 'SJF (Non-preemptive)',
    fullName: 'Shortest Job First',
    description: 'Selects the ready process with the smallest burst time.',
  },
  {
    id: 'PRIORITY',
    name: 'Priority (Non-preemptive)',
    fullName: 'Priority Scheduling',
    description: 'Runs highest priority ready process first (lower number = higher).',
  },
  {
    id: 'RR',
    name: 'Round Robin',
    fullName: 'Round Robin Scheduling',
    description: 'Preemptive time-sliced scheduling using a fixed time quantum.',
  },
];

const PALETTE = [
  '#2563eb',
  '#0d9488',
  '#7c3aed',
  '#d97706',
  '#db2777',
  '#059669',
  '#0284c7',
  '#ea580c',
  '#4f46e5',
  '#65a30d',
];

export function getProcessColor(processID) {
  if (processID === -1) return '#94a3b8';
  return PALETTE[Math.abs(processID - 1) % PALETTE.length];
}

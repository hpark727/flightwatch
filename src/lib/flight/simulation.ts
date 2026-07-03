let simulationOffsetDays = 0;

export function getSimulationDate() {
  const base = new Date();
  base.setHours(9, 0, 0, 0);
  base.setDate(base.getDate() + simulationOffsetDays);
  return base;
}

export function advanceSimulationDay() {
  simulationOffsetDays += 1;
  return getSimulationDate();
}

export function getSimulationDayKey() {
  return getSimulationDate().toISOString().slice(0, 10);
}

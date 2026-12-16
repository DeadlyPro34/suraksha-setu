const displayCopyOverrides: Record<string, string> = {
  "high rising water ,wehicles stucked": "Rapidly rising water, vehicles stuck",
  "Road block": "No additional details provided",
  "ALl good": "All clear: Task resolved",
  "Jobs done all the task completed and all good.": "All tasks completed successfully.",
};

export function displayEmergencyCopy(value: string | null | undefined) {
  return value ? displayCopyOverrides[value] ?? value : value;
}

export type ChoiceFields = {
  choiceGroup?: string;
  choiceId?: string;
};

// selectable alternatives share one small contract: group + id + selected value
export function isSelectedChoice(
  node: ChoiceFields,
  selectedForGroup: (group: string) => string | undefined,
): boolean {
  const group = node.choiceGroup;
  if (!group) return true;
  return node.choiceId === selectedForGroup(group);
}

export function choiceOptionsFromNodes<
  T extends { choiceId?: string; choiceLabel?: string },
>(
  nodes: readonly T[],
  groupLabel: (node: T) => string,
): { id: string; label: string; group: string }[] {
  return nodes.map((node) => ({
    id: node.choiceId ?? "",
    label: node.choiceLabel ?? node.choiceId ?? "",
    group: groupLabel(node),
  }));
}

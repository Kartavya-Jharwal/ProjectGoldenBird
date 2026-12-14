// Adapted from Twenty CRM by Twenty, AGPL-3.0. See public/open-source/twenty.
// Host arrays replace the record store. Retain fractional positions across filtered views.
const isDefined = <T>(value: T | undefined): value is T => value !== undefined;
const doNotTranslate = (message: string) => message;
export type RecordWithPosition = {
  id: string;
  position: number;
};

export const computeNewPositionOfDraggedRecord = ({
  arrayOfRecordsWithPosition,
  idOfItemToMove,
  idOfTargetItem,
  isDroppedAfterList,
}: {
  arrayOfRecordsWithPosition: RecordWithPosition[];
  idOfItemToMove: string;
  idOfTargetItem: string;
  isDroppedAfterList: boolean;
}) => {
  const targetItem = arrayOfRecordsWithPosition.find((recordToFind) => recordToFind.id === idOfTargetItem);

  if (!isDefined(targetItem)) {
    throw new Error(doNotTranslate(`Cannot find item to move for id : ${idOfTargetItem}`));
  }

  if (idOfItemToMove === idOfTargetItem) {
    return targetItem.position;
  }

  const targetPosition = targetItem.position;

  if (isDroppedAfterList) {
    return targetPosition + 1;
  }

  const sortedRecordsByAscendingPosition = [...arrayOfRecordsWithPosition].sort((a, b) => a.position - b.position);

  const indexOfItemToMove = sortedRecordsByAscendingPosition.findIndex(
    (recordToFind) => recordToFind.id === idOfItemToMove,
  );

  const itemToMoveIsNotInTable = indexOfItemToMove === -1;

  const indexOfTargetItem = sortedRecordsByAscendingPosition.findIndex(
    (recordToFind) => recordToFind.id === idOfTargetItem,
  );

  const shouldGoToFirstPosition = indexOfTargetItem === 0;

  if (shouldGoToFirstPosition) {
    return targetPosition - 1;
  }
  if (itemToMoveIsNotInTable) {
    const itemBeforeTargetItem = sortedRecordsByAscendingPosition[indexOfTargetItem - 1];

    const intermediaryPosition = targetItem.position - (targetItem.position - itemBeforeTargetItem.position) / 2;

    return intermediaryPosition;
  }

  const shouldGoAfterTargetItem = indexOfItemToMove < indexOfTargetItem;

  if (shouldGoAfterTargetItem) {
    const itemAfterTargetItem = sortedRecordsByAscendingPosition[indexOfTargetItem + 1];

    if (!isDefined(itemAfterTargetItem)) {
      return targetItem.position + 1;
    }

    const intermediaryPosition = targetItem.position + (itemAfterTargetItem.position - targetItem.position) / 2;

    return intermediaryPosition;
  }

  const itemBeforeTargetItem = sortedRecordsByAscendingPosition[indexOfTargetItem - 1];

  if (!isDefined(itemBeforeTargetItem)) {
    return targetItem.position - 1;
  }

  const intermediaryPosition = targetItem.position - (targetItem.position - itemBeforeTargetItem.position) / 2;

  return intermediaryPosition;
};

// Twenty record-selection/utils/getRecordIdsBetween.ts (AGPL-3.0).
export const getRecordIdsBetween = ({
  recordIds,
  firstRecordId,
  secondRecordId,
}: {
  recordIds: string[];
  firstRecordId: string;
  secondRecordId: string;
}) => {
  const firstIndex = recordIds.indexOf(firstRecordId);
  const secondIndex = recordIds.indexOf(secondRecordId);

  if (firstIndex === -1 || secondIndex === -1) {
    return [];
  }

  return recordIds.slice(Math.min(firstIndex, secondIndex), Math.max(firstIndex, secondIndex) + 1);
};

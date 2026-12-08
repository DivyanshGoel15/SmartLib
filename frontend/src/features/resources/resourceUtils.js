import { RESOURCE_DEPARTMENTS } from '../../constants/library.js';

export function getResourceId(resource) {
  if (!resource) return null;
  return resource.customId || resource.id || resource._id || null;
}

export function mergeDepartmentOptions(knownDepartments = RESOURCE_DEPARTMENTS, resources = []) {
  return Array.from(
    new Set([
      ...knownDepartments,
      ...resources.map(item => item.department).filter(Boolean)
    ])
  ).sort((a, b) => a.localeCompare(b));
}

export function getAvailabilityMeta(resource) {
  const hasTotal = resource?.totalQuantity !== undefined && resource?.totalQuantity !== null;
  const totalQuantity = hasTotal ? Number(resource.totalQuantity) : null;
  const hasAvailable =
    resource?.availableQuantity !== undefined && resource?.availableQuantity !== null;
  const availableQuantity = hasAvailable ? Number(resource.availableQuantity) : null;
  const issuedCopies =
    hasTotal && hasAvailable ? Math.max(0, totalQuantity - availableQuantity) : null;

  const isAvailable = availableQuantity !== null && availableQuantity > 0;
  const percentage =
    totalQuantity && totalQuantity > 0 && availableQuantity !== null
      ? Math.min(100, Math.max(0, (availableQuantity / totalQuantity) * 100))
      : 0;

  let progressClass = '';
  let statusLabel = 'Available';
  let statusClass = 'available';

  if (!hasAvailable) {
    progressClass = 'empty';
    statusLabel = 'Availability Unverified';
    statusClass = 'empty';
  } else if (availableQuantity === 0) {
    progressClass = 'empty';
    statusLabel = 'Out of Stock';
    statusClass = 'empty';
  } else if (totalQuantity && availableQuantity / totalQuantity <= 0.4) {
    progressClass = 'low';
    statusLabel = 'Low Stock';
    statusClass = 'low';
  }

  return {
    hasTotal,
    totalQuantity,
    hasAvailable,
    availableQuantity,
    issuedCopies,
    isAvailable,
    percentage,
    progressClass,
    statusLabel,
    statusClass
  };
}

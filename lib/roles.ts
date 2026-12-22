export const roles = ['resident', 'hotel', 'gate', 'admin'] as const;
export type Role = typeof roles[number];
export const roleLabel: Record<Role, string> = {
  resident: 'Resident', hotel: 'Hotel manager', gate: 'Gate staff', admin: 'Estate admin'
};
export const visitPurposes = ['Personal visit', 'Hotel guest', 'Delivery', 'Service', 'Other'] as const;
export const validHours = [1, 4, 8, 24, 48, 168] as const;
export const estateName = 'Cedar Grove Estate';

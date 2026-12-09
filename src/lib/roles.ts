export type TripRole = "owner" | "editor" | "viewer";

const ROLE_RANK: Record<TripRole, number> = {
  viewer: 1,
  editor: 2,
  owner: 3,
};

/** True when `role` meets or exceeds `required` in the owner > editor > viewer hierarchy. */
export function hasRoleEnough(role: TripRole, required: TripRole): boolean {
  return ROLE_RANK[role] >= ROLE_RANK[required];
}

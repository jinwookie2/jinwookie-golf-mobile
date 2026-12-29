const starter = "DR 3W 5W 4H 5i 6i 7i 8i 9i PW GW SW LW";


export type Club = {
  id: string;
  name: string;
  carry: number | null;
  loft: number | null;
};

export type Snapshot = Club[] | null;

export function starterBag(uuid: () => string): Club[] {
  return starter.split(" ").map((name) => ({
    id: uuid(), name, carry: null, loft: null,
  }));
}

export function parseClub(
  clubs: Club[],
  id: string,
  label: string,
  yards: string,
  degrees: string,
): Club {
  const name = label.trim();
  if (!name || name.length > 40 || /[\x00-\x1f]/.test(name))
    throw Error("Enter a club name up to 40 characters.");
  if (
    clubs.some(
      (c) => c.id !== id && c.name.toLowerCase() === name.toLowerCase(),
    )
  )
    throw Error("That club is already in your bag.");
  const carry = yards.trim() ? Number(yards) : null;
  const loft = degrees.trim() ? Number(degrees.replace(",", ".")) : null;
  if (carry !== null && (!Number.isInteger(carry) || carry < 1 || carry > 600))
    throw Error("Carry must be 1–600 whole yards.");
  if (loft !== null && (!Number.isFinite(loft) || loft < 0 || loft > 90))
    throw Error("Loft must be 0–90 degrees.");
  return { id, name, carry, loft };
}

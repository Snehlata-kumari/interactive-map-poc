/**
 * SAMPLE DATA: one floor plan per apartment type, in metres from the plan's top-left corner
 * (the balcony and the sea are at the top). Replace with the developer's real plans.
 */
export type RoomKind = "studio" | "living" | "kitchen" | "dining" | "balcony" | "master" | "bedroom" | "bathroom" | "ensuite" | "laundry" | "hall";

export interface Room { id: string; name: string; kind: RoomKind; rect: [x: number, y: number, w: number, h: number] }
export interface Plan { size: [w: number, h: number]; rooms: Room[] }

const room = (id: string, name: string, kind: RoomKind, x: number, y: number, w: number, h: number): Room =>
  ({ id, name, kind, rect: [x, y, w, h] });

export const PLANS: Record<string, Plan> = {
  Studio: {
    size: [9, 7],
    rooms: [
      room("balcony", "Balcony", "balcony", 0, 0, 9, 1.6),
      room("studio", "Living & sleeping", "studio", 0, 1.6, 5.6, 5.4),
      room("kitchen", "Kitchen", "kitchen", 5.6, 1.6, 3.4, 2.6),
      room("bathroom", "Bathroom", "bathroom", 5.6, 4.2, 3.4, 2.8),
    ],
  },
  "1 bedroom": {
    size: [11, 9],
    rooms: [
      room("balcony", "Balcony", "balcony", 0, 0, 11, 1.6),
      room("living", "Living & dining", "living", 0, 1.6, 6, 4.4),
      room("master", "Bedroom", "master", 6, 1.6, 5, 4.4),
      room("kitchen", "Kitchen", "kitchen", 0, 6, 3.6, 3),
      room("laundry", "Laundry", "laundry", 3.6, 6, 2.4, 1.3),
      room("hall", "Entrance", "hall", 3.6, 7.3, 2.4, 1.7),
      room("bathroom", "Bathroom", "bathroom", 6, 6, 5, 3),
    ],
  },
  "2 bedrooms": {
    size: [13, 10],
    rooms: [
      room("balcony", "Balcony", "balcony", 0, 0, 13, 1.6),
      room("living", "Living room", "living", 0, 1.6, 5.4, 4.6),
      room("dining", "Dining", "dining", 5.4, 1.6, 3, 4.6),
      room("master", "Master bedroom", "master", 8.4, 1.6, 4.6, 4.6),
      room("kitchen", "Kitchen", "kitchen", 0, 6.2, 3.2, 3.8),
      room("laundry", "Laundry", "laundry", 3.2, 6.2, 1.8, 1.6),
      room("hall", "Entrance", "hall", 3.2, 7.8, 1.8, 2.2),
      room("bedroom-2", "Bedroom 2", "bedroom", 5, 6.2, 3.8, 3.8),
      room("bathroom", "Bathroom", "bathroom", 8.8, 6.2, 2, 3.8),
      room("ensuite", "En-suite", "ensuite", 10.8, 6.2, 2.2, 3.8),
    ],
  },
  "3 bedrooms": {
    size: [16, 11],
    rooms: [
      room("balcony", "Balcony", "balcony", 0, 0, 16, 1.6),
      room("living", "Living room", "living", 0, 1.6, 6, 5),
      room("dining", "Dining", "dining", 6, 1.6, 3.4, 5),
      room("master", "Master bedroom", "master", 9.4, 1.6, 6.6, 5),
      room("kitchen", "Kitchen", "kitchen", 0, 6.6, 3.4, 4.4),
      room("laundry", "Laundry", "laundry", 3.4, 6.6, 1.8, 1.6),
      room("hall", "Entrance", "hall", 3.4, 8.2, 1.8, 2.8),
      room("bedroom-2", "Bedroom 2", "bedroom", 5.2, 6.6, 3.6, 4.4),
      room("bathroom", "Bathroom", "bathroom", 8.8, 6.6, 1.8, 4.4),
      room("bedroom-3", "Bedroom 3", "bedroom", 10.6, 6.6, 3.2, 4.4),
      room("ensuite", "En-suite", "ensuite", 13.8, 6.6, 2.2, 4.4),
    ],
  },
};

export const planFor = (type: string): Plan => PLANS[type] ?? PLANS.Studio;

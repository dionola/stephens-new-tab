export type Reminder = {
  id: string;
  name: string;
  list: string;
  due: string | null;
  allDay?: boolean;
  priority: number;
  flagged: boolean;
  notes: string | null;
};

export type ReminderList = { id: string; name: string; colour: string | null };

export type Response = { lists: ReminderList[]; items: Reminder[] };

export type Data = {
  lists: string[]; // empty = all
  max: number;
  showNotes: boolean;
  showAdd: boolean;
  addTo: string; // list name, "" = default list
  dueOnly: boolean;
  title: string;
};

export const defaultData: Data = {
  lists: [],
  max: 6,
  showNotes: false,
  showAdd: true,
  addTo: "",
  dueOnly: false,
  title: "Reminders",
};

export function visibleReminders(items: Reminder[], data: Data, now = new Date()): Reminder[] {
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
  return items.filter(
    (r) =>
      (!data.lists.length || data.lists.includes(r.list)) &&
      (!data.dueOnly || (r.due && Date.parse(r.due) < endOfToday)),
  );
}

const dbx = db.getSiblingDB("elya_db");
const uid = () => "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => {
  const r = Math.random() * 16 | 0;
  return (c === "x" ? r : (r & 3 | 8)).toString(16);
});
const types = [
  { name: "Стандарт", price: 3500, features: ["Wi-Fi", "Телевизор"] },
  { name: "Комфорт", price: 4800, features: ["Wi-Fi", "Телевизор", "Кондиционер"] },
  { name: "Семейный", price: 6200, features: ["Wi-Fi", "Две кровати", "Кондиционер"] },
  { name: "Люкс", price: 9000, features: ["Wi-Fi", "Кондиционер", "Мини-бар", "Балкон"] },
];
let added = 0;
for (let floor = 1; floor <= 4; floor++) {
  for (let n = 1; n <= 5; n++) {
    const room_number = String(floor * 100 + n);
    if (dbx.rooms.findOne({ room_number })) continue;
    const t = types[(floor + n) % types.length];
    const id = uid();
    dbx.rooms.insertOne({
      id, room_number, floor, photos: [],
      price_per_night: t.price + floor * 200,
      description: t.name + ", " + floor + " этаж",
      status: "available", features: t.features,
    });
    dbx.room_status.insertOne({
      room_id: id, light: "off", ac: "off", temperature: 22.5,
      humidity: 65.0, door_locked: true, last_updated: new Date(),
    });
    added++;
  }
}
print("Добавлено: " + added + ", всего номеров: " + dbx.rooms.countDocuments());
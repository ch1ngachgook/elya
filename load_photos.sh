#!/bin/bash
cd "$(dirname "$0")"
docker compose exec -T localstack awslocal s3 mb s3://hotel-rooms-images 2>/dev/null
docker compose exec -T mongo mongosh elya_db --quiet --eval 'db.rooms.updateMany({}, {$set: {photos: []}})' > /dev/null
ids=$(docker compose exec -T mongo mongosh elya_db --quiet --eval 'db.rooms.find().forEach(r => print(r.id))' | tr -d '\r')
i=0; ok=0; fail=0
for id in $ids; do
  img="room_images/room$((i % 5 + 1)).jpg"
  if curl -sf --ssl-no-revoke --cacert certs/root_cert.pem -F "file=@$img" "https://localhost:8443/api/rooms/$id/upload-photo" > /dev/null; then
    ok=$((ok + 1))
  else
    echo "ОШИБКА загрузки для $id"
    fail=$((fail + 1))
  fi
  i=$((i + 1))
done
echo "Загружено: $ok, ошибок: $fail (всего номеров: $i)"
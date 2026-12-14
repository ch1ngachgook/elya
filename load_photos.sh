#!/bin/bash
docker compose exec -T localstack awslocal s3 mb s3://hotel-rooms-images 2>/dev/null
docker compose exec -T mongo mongosh elya_db --quiet --eval 'db.rooms.updateMany({}, {$set: {photos: []}})' > /dev/null
ids=$(docker compose exec -T mongo mongosh elya_db --quiet --eval 'db.rooms.find().forEach(r => print(r.id))' | tr -d '\r')
i=0
for id in $ids; do
  img="room_images/room$((i % 5 + 1)).jpg"
  curl -s -F "file=@$img" "http://localhost:8080/api/rooms/$id/upload-photo" > /dev/null
  i=$((i + 1))
done
echo "Фото загружены для $i номеров"
#!/usr/bin/env bash
set -e
cd "$(dirname "$0")/.."
mkdir -p certs && cd certs

# Корневой
openssl genpkey -algorithm EC -pkeyopt ec_paramgen_curve:P-256 -out root_key.pem
openssl req -new -subj "/CN=Root CA" -addext "basicConstraints=critical,CA:TRUE" -key root_key.pem -out root_csr.pem
openssl x509 -req -in root_csr.pem -copy_extensions copyall -key root_key.pem -days 3650 -out root_cert.pem

# Промежуточный
openssl genpkey -algorithm EC -pkeyopt ec_paramgen_curve:P-256 -out intermediate_key.pem
openssl req -new -subj "/CN=Intermediate CA" -addext "basicConstraints=critical,CA:TRUE" -key intermediate_key.pem -out intermediate_csr.pem
openssl x509 -req -in intermediate_csr.pem -copy_extensions copyall -CA root_cert.pem -CAkey root_key.pem -CAcreateserial -days 3650 -out intermediate_cert.pem

# Листовой
openssl genpkey -algorithm EC -pkeyopt ec_paramgen_curve:P-256 -out leaf_key.pem
openssl req -new -subj "/CN=localhost" \
  -addext "basicConstraints=critical,CA:FALSE" \
  -addext "subjectAltName=DNS:localhost,IP:127.0.0.1" \
  -key leaf_key.pem -out leaf_csr.pem
openssl x509 -req -in leaf_csr.pem -copy_extensions copyall -CA intermediate_cert.pem -CAkey intermediate_key.pem -CAcreateserial -days 365 -out leaf_cert.pem

cat leaf_cert.pem intermediate_cert.pem > fullchain.pem
openssl verify -show_chain -trusted root_cert.pem -untrusted intermediate_cert.pem leaf_cert.pem
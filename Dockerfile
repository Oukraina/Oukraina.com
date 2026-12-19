FROM alpine:3.22

ARG PB_VERSION=0.43.3
ARG PB_DOWNLOAD=https://ganigeorgiev.com/meta/pocketbase/pocketbase/download

RUN apk add --no-cache ca-certificates unzip tzdata

WORKDIR /tmp/pb
RUN wget -q "${PB_DOWNLOAD}/v${PB_VERSION}/pocketbase_${PB_VERSION}_linux_amd64.zip" \
    && wget -q "${PB_DOWNLOAD}/v${PB_VERSION}/checksums.txt" \
    && grep " pocketbase_${PB_VERSION}_linux_amd64.zip\$" checksums.txt | sha256sum -c - \
    && unzip -q "pocketbase_${PB_VERSION}_linux_amd64.zip" pocketbase -d /pb \
    && chmod +x /pb/pocketbase \
    && rm -rf /tmp/pb

WORKDIR /pb
COPY pb_hooks /pb/pb_hooks

EXPOSE 8080

CMD ["/pb/pocketbase", "serve", "--http=0.0.0.0:8080", "--dir=/pb/pb_data", "--hooksDir=/pb/pb_hooks"]

# OPC UA

Start with server time to verify the session and node read. Then substitute a device variable. The sample targets an anonymous endpoint on an isolated test server.

[Download opc-ua.json](./velaedge/protocols/opc-ua.json) · [Import and subscribe](protocol-lab.md) · [Manual setup](capabilities.md)

## Configure the endpoint and identity

1. Select OPC UA and enter the full advertised URL including its path. The example assumes a test server at `opc.tcp://127.0.0.1:4840/`.
2. Check `version.protocolConnections[0].opc_ua`. The sample uses `none` for both policy and message mode with `anonymous` identity for local testing only. If the product form shows only the endpoint, use the [sample import](protocol-lab.md) to supply this object.
3. Match a combination the server offers, for example `basic256_sha256` with `sign_and_encrypt`. For `authMode` set to `username`, supply `username`, set `passwordEnv` to `VELAEDGE_OPCUA_PASSWORD` and supply the password in the Runtime environment. X.509 identity requires user certificate and private key paths.
4. Check Runtime access to `pkiDir` and have the administrator establish certificate trust. Keep `verifyServerCerts` true and `trustServerCerts` false.

## Choose an address type

| Type | Settings |
| --- | --- |
| Node ID `node_id` | Set `server_time` to `i=2258`, type `string`, read only. For a vendor variable such as `ns=2;s=Pump/Pressure`, match the server data type. |
| Browse path `browse_path` | To read the integer service level, start at `i=2253` and add namespace index 0 with target name `ServiceLevel`. Add one element per level. |

## Verify delivery and troubleshoot

Bind the point set and [configure the flow](flows.md) to publish to `lab/{edge_id}/opc-ua`. For the sample, subscribe to `lab/edge-dev/opc-ua`.

- Compare two messages. The `server_time` string should advance. If the session fails, check the endpoint path, policy, mode, credentials and certificates. For an individual node check the namespace index, identifier and read permission.
- Writable variables also require the exact UA built-in type. For a server variable declared `UInt16`, select `UInt16` for `writeDataType`.

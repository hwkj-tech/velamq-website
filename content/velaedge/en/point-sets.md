# Point sets and offline preview

Use one Modbus RTU point as a template for seven pressure readings. Check the address layout and scaling before using the set in a product. No serial port or broker is required for the preview.

## Configure the first point

In Cloud, open Data points → New point set. Choose a test project, enter `pump-pressure` for Point set ID and Pump pressure for the name, then select Modbus RTU. Create a project under Projects first if needed.

| Field | Example |
| --- | --- |
| Point ID / Semantic ID | `pressure_01` / `pump.pressure.01` |
| Address type / Address | Holding register / `40001` |
| Data type / Access / Interval | `float32` / Read-only / `1000` ms |
| Read processing | Add Linear scaling with factor `0.1` and offset `0`, then Rounding to `2` decimal places |
| Engineering unit | `MPa` |

The example uses a 32-bit floating-point register encoding. Each value occupies two consecutive 16-bit registers, so the next starts at `40003`. Verify the address convention, encoding, byte order and word order against the device map. Do not scale twice.

## Generate six more points

1. Select `pressure_01` and open Generate. Check the patterns `pressure_{n}` and `pump.pressure.{n}`.
2. Set Starting index to `2`, Count to `6`, First address to `40003` and Address stride to `2`. The last row should show `pressure_07` at `40013`.
3. Try a stride of `1` to see the overlap warning. Restore `2` and select Apply to draft. The seven points are not saved yet. You can undo the batch before editing further.

![The original point is retained and six points are added with a stride of two.](velaedge/ve-batch-en.png)

Each batch generates 1–256 points. The template supplies polling, decoding, access and read processing settings. Duplicate point IDs block generation; overlapping addresses raise a warning. For IEC 101 (`1:1:1001`) and IEC 104 (`1:1001`), only the final information object address increments.

## Check the sample JSON

Open Check & preview. Enter `76.52`, `81`, `79.29`, `70.55`, `83.72`, `85` and `77.8` in order. These are decoded values, not raw bytes. The first value scales to `7.652` and rounds to `7.65 MPa`. The JSON keeps numeric values without appending the unit.

![Offline preview shows the scaling and rounding steps and seven valid outputs.](velaedge/ve-lab-en.png)

Issues only filters the list. The JSON still includes all valid outputs by point ID, excluding errors and write-only points. Sample inputs are not saved. The preview does not execute a flow or publish to a broker.

Save the point set and continue to [Collection flows and VelaMQ](flows.md).

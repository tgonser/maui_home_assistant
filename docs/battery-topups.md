# Mākena batteries: how the house gets ready for the evening

*Last updated Dec 12 2026. Code: `ha-config/maui_battery_balance.yaml`.*

The house has two Tesla systems behind one utility meter:

| | Battery | Feeds |
|---|---|---|
| **System 1** | about 44 kWh | mudroom panel, AC condensers |
| **System 2** | about 63 kWh | garage, pool, water heater |

Power costs about **25¢/kWh by day**, **49¢ overnight** and **73¢ from 5 to 9 PM**. The goal
is to start 5 PM with both batteries as full as possible, so the house buys little or
nothing in the evening. Any power that has to come from the grid should be bought by day.

## What runs each day (9 AM–3:30 PM)

1. **Balancer** (since Nov 22): when one system is full and sending solar out to the grid,
   the other system charges from that spare solar.
2. **System 2 daytime top-up** (since Dec 8): System 2 runs more of the house on less
   solar, so it charges from the grid by day, up to **80%**.
3. **Cloudy-day top-up** (new Dec 12):
   - **The check:** at **12:30 PM**, if System 1 is below **50%**, it's a cloudy day.
     On sunny days System 1 is already at 57–100% by 1 PM.
   - **System 1:** charges from the grid at the daytime rate, up to **80%**.
   - **System 2:** its top-up target goes up from 80% to **95%**.
   - The cloudy-day mark clears at midnight.

Everything stops at **3:30 PM**. Safety checks at 3:45, 4:15 and 4:40 PM put both batteries
back to normal (10% reserve), so nothing carries into the 5 PM peak. Storm prep and
Tesla Storm Watch always take priority.

## Why the cloudy-day top-up was added

On Dec 11 the afternoon clouded over. System 2's top-up only reached 51%, and System 1
peaked at 40%. Both were nearly empty by 9 PM. The house bought about **3.4 kWh at the
73¢ peak rate** and about **20 kWh overnight at 49¢**. Bought by day instead, the same
power would have cost about 25¢.

The solar forecast isn't used for this: it has been reading about a third of what the
panels really make. System 1's charge at midday is a better sign of a cloudy day.

## Settings (Home Assistant helpers)

| Helper | Default | What it does |
|---|---|---|
| `input_boolean.maui_balance_enabled` | on | Master switch for everything above |
| `input_boolean.maui_s2_topup_enabled` | on | System 2 daytime top-up |
| `input_number.maui_s2_topup_target` | 80% | System 2 target on normal days |
| `input_boolean.maui_cloudy_topup_enabled` | on | Cloudy-day top-up |
| `input_number.maui_cloudy_day_soc` | 50% | Cloudy day if System 1 is below this at 12:30 PM |
| `input_number.maui_s1_topup_target` | 80% | System 1 target on cloudy days |
| `input_boolean.maui_cloudy_day` | set daily | Today counted as cloudy (read-only in practice) |

## Where to see it

- **Wall › Energy:** the "Battery balance" line says what's happening, for example
  "Cloudy day: topping up System 1 to 80% and System 2 to 95% (daytime rate)".
- **Home Assistant logbook**, under "Maui Battery Balance": every change, with the reason.
- `sensor.maui_system_1_charge_at_5_pm` and `sensor.maui_system_2_charge_at_5_pm`: the
  numbers that matter most.

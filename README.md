# Maestro Lift Review

[Open the review tool](https://timkeeeeeen.github.io/maestro-lift-review/) · [Ask a reporting question](https://github.com/timkeeeeeen/maestro-lift-review/discussions)

Check how to describe a difference in survey responses before you put it in a report. The tool separates percentage points from relative change, shows how rounding affects the comparison and checks when a full 15 days have passed since the study ended.

## A worked example

In the fictional example from [Maestro’s LinkedIn brand lift guide](https://maestrogtm.com/linkedin-brand-lift-study/), 24% of the test group and 20% of the control group gave the desired response.

- The difference is 4 percentage points.
- Dividing 4 by the control rate of 20 gives 20% relative change. A zero control rate makes this calculation undefined.
- If the rates were rounded to whole percentages, the underlying difference could be anywhere from about 3 to 5 percentage points. Enter 24.0 and 20.0 instead and the range narrows to 3.9 through 4.1.

The tool bounds each rate by half the unit of its last displayed digit, then clips the endpoints to 0% and 100%. It subtracts the highest possible control rate from the lowest possible test rate, and vice versa. These conservative bounds assume nearest rounding. They describe how much precision the display hides. They tell you nothing about statistical significance.

## Check a report

Enter the UTC end of the study and the time you checked it. The example ends on December 1 at 23:59 UTC. The 15-day waiting period runs through December 16 at 23:59 UTC. The first minute after that is December 17 at 00:00 UTC.

Copy the native status exactly or leave it unknown. Even after the waiting period, confirm the estimates in the platform. The tool cannot infer probability, account eligibility, incremental sales or whether the platform has finished processing the study. It does not reproduce LinkedIn’s adjustments.

## Run locally

Use Node.js 22 or later for tests and a local web server to load the ES modules. There are no package dependencies.

```sh
node --test engine.test.mjs
python3 -m http.server 8080 --bind 127.0.0.1
```

Visit http://127.0.0.1:8080/. Calculations run in your browser. Copy review puts the summary on your clipboard or selects it for manual copying when clipboard access is unavailable. Keep real account data private and use fictional numbers in public questions.

MIT license.

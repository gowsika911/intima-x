# INTIMA-X

**Smart Intimation Manager**

INTIMA-X is a lightweight, browser-based notification management prototype. It helps users organise important intimations into priority groups, configure how long each item remains visible, and view notifications through a simple dashboard.

## Features

### Priority-based organisation
- **High priority:** Critical notifications.
- **Medium priority:** Standard notifications.
- **Low priority:** Informational notifications.
- Dashboard counters show the number of active intimations in each priority group.

### Create and manage intimations
- Add an application or system source, sender, and description.
- Assign a priority tier.
- Configure an optional recurring-alert interval in hours.
- Set an active visibility duration in days, months, or years.
- View notifications in their respective priority pools.
- Delete individual notifications or clear all locally stored data.

### Alert behaviour
- High- and medium-priority items support configured recurring alert counts.
- Low-priority items do not use recurring sound alerts.
- An alert sound is included; browser autoplay restrictions may require user interaction.

## Technology Stack

| Technology | Purpose |
|---|---|
| HTML5 | Page structure and forms |
| CSS3 | Layout, styling, transitions, and animations |
| JavaScript | Notification logic, validation, priority filtering, and alerts |
| Browser Local Storage | Client-side persistence of notification data |

## Project Structure

~~~text
intima-x/
├── index.html     # Main dashboard and priority counters
├── add.html       # Form to create a new intimation
├── high.html      # High-priority notification pool
├── medium.html    # Medium-priority notification pool
├── low.html       # Low-priority notification pool
├── script.js      # Data handling, validation, and notification logic
├── style.css      # Shared styles and responsive visual effects
└── README.md      # Project documentation
~~~

## Getting Started

### Requirements
- A modern web browser
- No backend, database server, package installation, or build step is required for the current prototype.

### Run locally
1. Clone or download this repository:

~~~bash
git clone https://github.com/gowsika911/intima-x.git
~~~

2. Open the project folder.
3. Open `index.html` in a modern browser.
4. Select the add button to create an intimation.
5. Choose a priority tier and configure its visibility duration.
6. Return to the dashboard and open a priority pool to view its items.

## How It Works

1. The dashboard reads saved notification data and displays active counts for each priority.
2. The add form validates the required application name, priority, and visibility duration.
3. JavaScript calculates an expiry timestamp and stores each intimation in browser Local Storage.
4. Priority pages filter the stored items and display notifications that have not expired.
5. Users can remove an individual item or clear all saved intimations from the dashboard.

## Data and Browser Storage

INTIMA-X currently stores data in the browser's Local Storage under the key `intimations`.

- Data is local to the browser profile and origin where the application is opened.
- Clearing browser site data can remove saved intimations.
- The current version does not synchronise data across devices or users.
- This prototype does not include a server-side database or user authentication.

## Current Limitations

- The incident-time field is collected but is not currently used to schedule alerts.
- Alert and viewed-state behaviour is implemented in client-side JavaScript and may need refinement for reliable recurring notifications.
- Browser audio playback can be restricted until the user interacts with the page.
- The application is a prototype and should not be relied on as a mission-critical notification service.

## Future Improvements

- Correct and test dashboard counter and alert initialisation flows.
- Improve recurring-alert scheduling and notification viewed-state handling.
- Safely render user-provided notification content.
- Use the incident-time field in alert scheduling.
- Add automated tests and accessibility improvements.
- Consider a backend and database if cross-device persistence or multi-user access is required.

---

Developed by **Gowsika E.**
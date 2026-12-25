# Ride Board: requirements and context

Last updated: December 24, 2026. Status: idea stage, building a minimal prototype.

## 1. What it is

Ride Board is a message board for trips. A passenger posts where they are going and what they would like to pay. Drivers who see the post contact the passenger directly. The two of them settle everything else between themselves.

The closest comparison is Craigslist, not Uber.

## 2. Why it exists

The idea came from a Reddit thread: a rider and an Uber driver agreed to skip the app, paid through Venmo, and avoided a large share of Uber's fees. Ride Board makes that first introduction possible without a company taking a cut.

## 3. Principles

1. **Connection only.** The app introduces people. It does not handle the deal.
2. **Not for profit.** No commission or cut of any ride. Ads may be used to cover operating costs, nothing more.
3. **A board, not a rideshare company.** The product, wording and features should all reflect this.
4. **Keep it light.** As little server logic, data and infrastructure as possible.
5. **Minimal first.** The prototype proves the flow. Safety features come before any public launch.

## 4. V1 requirements

The app has two tabs: **I need a ride** for passengers and **I'm driving** for drivers.

### Passenger
- Chooses how to be contacted, for example by text message, and gives their number, email or username.
- Selects a start point and an end point on a map. The post shows the exact address of each.
- States what they would like to pay, as a starting point for negotiation.
- Publishes the trip where nearby drivers can see it. Every trip is for right now, so there is no date or time to choose.
- Has one trip posted at a time, and manages it on the passenger tab.
- Edits the trip, or takes it down when they no longer need it.
- Trips are deleted from the database one hour after posting. Editing a trip does not extend the hour.

### Driver
- Sees posted trips nearby. The driver tab is closed to anyone who has a trip posted, until they remove it.
- Opens a trip to see its details, with links to contact the passenger and to see the route in Google Maps. The passenger's name shows only in the details, and contact details stay hidden until the driver asks for them.
- Contacts the passenger on the passenger's chosen app and arranges any deal they like.

### Happens outside the app
- Messaging
- Price negotiation and agreement
- Payment

### Not in the prototype
- Accounts or login, for passengers or drivers
- Reporting posts

### Details
- Passenger gives a first name.
- Contact options, in this order: text message (the default), WhatsApp, email, Telegram.
- The driver's first message is prefilled and opens in the chosen app. Copy buttons are there as a backup.
- A passenger can edit or remove their own post using a secret code saved on their device. With no accounts, the one-trip limit applies per device.

### Kept out to stay a board
Automatic matching, an "accept ride" button, in-app bidding, live driver tracking, and push alerts to nearby drivers. Each one makes the app look more like a rideshare service.

## 5. The prototype is done when

1. A passenger can post a trip on one phone.
2. A driver can see it on a second phone.
3. The driver can open the passenger's messaging app from the post.
4. The passenger can take the post down.

No login is needed for any step. Test only with made-up trips and the owner's own contact details.

## 6. Server side

### Data: one table, Trips
| Field | Notes |
|---|---|
| Start and end | Exact coordinates and address for each |
| Offer | Whole dollars |
| Posting time | Used to delete the trip after an hour |
| First name | |
| Contact app and handle | Never included in the list of trips |
| Edit code | Stored hashed |

### Actions
1. **Post** a trip and return its secret code
2. **List** current trips, without contact details
3. **Get contact** for one trip
4. **Edit** a trip, with its code
5. **Remove** a trip, with its code

The browser should go through these actions only, never read the table directly. Keep keys out of the code and out of Git.

A managed service such as Supabase would cover this without running a server.

### On the phone, not the server
Map display, choosing points, distance estimates, writing the message, opening the messaging app.

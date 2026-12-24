# Ride Board: requirements and context

Last updated: December 24, 2026. Status: idea stage, building a minimal prototype.

Each item is one of two kinds:
- **Decided**: the owner said so. Don't change it without asking.
- **Suggested**: proposed by Claude, not confirmed. Fine as a default, easy to change.

## 1. What it is

Ride Board is a message board for trips. A passenger posts where they are going and what they would like to pay. Drivers who see the post contact the passenger directly. The two of them settle everything else between themselves.

The closest comparison is Craigslist, not Uber.

## 2. Why it exists

The idea came from a Reddit thread: a rider and an Uber driver agreed to skip the app, paid through Venmo, and avoided a large share of Uber's fees. Ride Board makes that first introduction possible without a company taking a cut.

## 3. Principles (decided)

1. **Connection only.** The app introduces people. It does not handle the deal.
2. **Not for profit.** No commission or cut of any ride. Ads may be used to cover operating costs, nothing more.
3. **A board, not a rideshare company.** The product, wording and features should all reflect this.
4. **Keep it light.** As little server logic, data and infrastructure as possible.
5. **Minimal first.** The prototype proves the flow. Safety features come before any public launch.

## 4. V1 requirements

### Passenger (decided)
- Chooses how to be contacted, for example WhatsApp, and gives their handle or number.
- Selects a start point and an end point on a map. The post shows the exact address of each.
- States what they would like to pay, as a starting point for negotiation.
- Publishes the trip where nearby drivers can see it. Every trip is for right now, so there is no date or time to choose.

### Driver (decided)
- Sees posted trips nearby.
- Contacts the passenger on the passenger's chosen app and arranges any deal they like.

### Happens outside the app (decided)
- Messaging
- Price negotiation and agreement
- Payment

### Not in the prototype (decided)
- Accounts or login, for passengers or drivers
- Reporting posts

### Suggested details
- Passenger gives a first name.
- Contact options: WhatsApp, Signal, Telegram, text message.
- The driver's first message is prefilled and opens in the chosen app. Signal does not support prefilled text, so offer copy buttons.
- Posts disappear from the list one hour after posting.
- A passenger can remove their own post using a secret code saved on their device.
- Drivers see a reminder about permits and insurance before contacting someone.

### Kept out to stay a board (suggested)
Automatic matching, an "accept ride" button, in-app bidding, live driver tracking, and push alerts to nearby drivers. Each one makes the app look more like a rideshare service.

## 5. The prototype is done when

1. A passenger can post a trip on one phone.
2. A driver can see it on a second phone.
3. The driver can open the passenger's messaging app from the post.
4. The passenger can take the post down.

No login is needed for any step. Test only with made-up trips and the owner's own contact details.

## 6. Server side

### Data: one table, Trips (suggested)
| Field | Notes |
|---|---|
| Start and end | Exact coordinates and address for each |
| Expiry time | One hour after posting, used to hide old trips |
| Offer | Whole dollars |
| First name | |
| Contact app and handle | Never included in the list of trips |
| Edit code | Stored hashed |

### Actions (suggested)
1. **Post** a trip and return its secret code
2. **List** current trips, without contact details
3. **Get contact** for one trip
4. **Remove** a trip, with its code

The browser should go through these actions only, never read the table directly. Keep keys out of the code and out of Git.

A managed service such as Supabase would cover this without running a server (suggested).

### On the phone, not the server
Map display, choosing points, distance estimates, writing the message, opening the messaging app.

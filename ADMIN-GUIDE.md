# LYC Admin guide (for youth leaders)

Everything here works on a phone. Go to `[DOMAIN]/admin` and sign in with the email
and password an admin gave you.

The live database is connected (Dec 2026): everything you add here appears on the
public site. It starts empty, so the home page says the next camp's dates are coming
soon until you publish an event.

## Who can do what

| | Admin | Editor | Check-in volunteer |
|---|---|---|---|
| Events (create, publish, duplicate) | ✓ | | |
| Programme, news, announcements, speakers, leaders | ✓ | ✓ | |
| Live Q&A and polls, gallery, testimonies | ✓ | ✓ | |
| Registrations, payments, health info, exports, group emails | ✓ | | |
| Prayer requests, feedback, Emails | ✓ | | |
| Check-in at the gate | ✓ | | ✓ |
| Users & roles | ✓ | | |

Editors never see anyone's personal details. Check-in volunteers see only a name and
ticket.

## Giving someone access (admins)
1. Ask the person which email they want to use.
2. Create their login in Supabase (Authentication → Users → Add user).
3. In the admin site, open **Users & roles** and pick their role. It saves straight away.
   Choose **No access** to remove someone. You can't change your own role: ask another admin.

---

## Before camp

### Add an event (admins)
1. **Events → New event.** Fill in the name, dates, venue, price, deposit, capacity and ages.
   Prices are in rand. Leave the deposit empty if people pay the full amount up front.
2. Fill in "What to bring" (one item per line) and the FAQs (`Q:` and `A:` lines).
3. Save. It stays hidden until you press **Publish**.
4. Next year: open last year's event and press **Duplicate**. It makes a hidden copy:
   change the dates, then publish. You can only delete an event with no registrations.

### Build the programme
1. **Programme**, pick the event, then **+ Add** under a day.
2. Each session has a time, title, type (worship, word, workshop...), speaker and venue.
3. To move things around, use the arrows (or drag on a computer). The day keeps its start
   time and breaks; sessions that start at the same time move together.
4. Changes reach campers' phones within seconds. During camp (or within 24 hours of it)
   changed sessions get an **Updated** badge. Press **Clear "Updated" badges** when things
   have settled.

### News, announcements, speakers and leaders
- **News**: write a post, then choose Draft, Publish now, or Schedule.
- **Announcements**: the bar at the top of every page. Choose **Urgent** for things like a
  late bus. Press **End now** when it no longer applies.
- **Speakers**: name, photo and bio. Big photos are resized automatically.
- **Leaders**: the people shown under **Our leaders** on the About page. Each has a name,
  role (e.g. "Senior Pastor"), short bio and photo. Tick **Main leader / pastor** for the
  person shown large at the top; only one person can have it, so ticking it for someone
  new moves it from whoever had it. **Order** sets the order of everyone else (lower
  numbers first). Only use photos the person has agreed to share.

---

## Registrations (admins)

**Registrations** shows everyone for the chosen event, with counts at the top. Tap a person
to open their booking.

- **Save payment**: record money when it arrives (choose the payment status and amount).
  Leave "Email them that payment was received" ticked to send them their ticket.
  They become *Confirmed* once paid (or deposit paid) and, if under 18, once a parent has
  consented.
- **Proof of payment**: if they uploaded one, it opens from their booking.
- **Parent consent**: if a parent signed a paper form, tick the boxes and press
  **Record consent**. You can also **Resend consent email**.
- **Email them their booking link**: sends a fresh link to their booking page.
- **Notes**: private to admins. Don't put medical details here.
- **Cancel this registration**: frees the spot. If there's a waitlist, the next person is
  offered the spot by email and has 24 hours to take it.
- **Health & dietary info**: you must give a reason each time, and every view is logged.
  The kitchen summary shows diets and allergies without names.
- **Download list (CSV)**: opens in Excel or Google Sheets.

### Email everyone
**Registrations → Email everyone.** Pick the group (confirmed only, everyone registered, or
the waitlist), write a subject and message, tick the check box and send. People who share
an email get it once. Every group email is listed under "Sent before".

> **Right now emails are only logged, not sent.** You can read every email under
> **Emails**. Real sending starts once an email service key is added (see README). Until
> then, if someone needs their link, copy it from the Emails page and send it by WhatsApp.

---

## During camp

### Check-in at the gate
1. **Check-in** and allow the camera.
2. Scan the QR code on the person's ticket (phone or printout), or type their reference
   (like `LYC27-0042`).
3. You'll see a warning if they haven't paid or a parent hasn't consented: send them to
   an admin.

### Live Q&A and polls
1. **Live Q&A & polls**, pick the event and session (it picks the one on now).
2. Campers open the session from the programme ("Ask a question & vote") and send
   questions from 30 minutes before it starts until 2 hours after. Nothing shows until you
   press **Put on board**. Use **Hide** for anything unsuitable and **Mark answered** once
   the speaker has covered it. Refresh the page to see new questions.
3. **New poll**: a question and 2 to 6 options (one per line). Tick "Open it now", or open
   it later. Untick "Show results" to keep results off phones. **Close** it when you're done.
   Each phone can vote once.
4. **Open projector screen** on the hall laptop. It shows the questions on the board, the
   open poll and a QR code to join, and updates every 5 seconds.

### Prayer requests (admins: the prayer team)
**Prayer requests** lists new requests. Press **Prayed for** when done. A request can go on
the public prayer wall only if the person ticked "you may share this", and only once you
press **Put on prayer wall**. Never copy prayer requests anywhere else. They're deleted
automatically after 90 days.

---

## After camp

### Photos
1. **Gallery**: create an album and link it to the event.
2. The album shows a **Don't photograph** list: under-18s whose parent said no to photos
   or hasn't confirmed yet. Keep this list to yourself.
3. Choose photos (you can pick many), tick the box to confirm nobody on the list can be
   recognised, then upload. Big photos are resized automatically.
4. Tick **Published** and save when the album is ready. If anyone asks for a photo to be
   taken down, delete it straight away.

### Testimonies
**Testimonies** lists stories people sent in. Read each one, then **Publish** or
**Don't publish**. If a story mentions someone else's private details, don't publish it:
ask the person to send it again without them.

### Feedback (admins)
The day after an event ends, confirmed campers get a thank-you email with the feedback link
(`/events/<event>/feedback`, open from the start of the event until 60 days after). It's
anonymous. **Feedback** shows the average rating, how many would come again, and comments.

---

## Automatic jobs (every day at 07:00)
- Waitlist offers that weren't taken in time lapse, and the spot goes to the next person.
- Reminder emails 7 days and 1 day before an event.
- Thank-you email with the feedback link the day after an event.
- Health info deleted 30 days after an event; old registrations anonymised; prayer
  requests deleted after 90 days.

## If something goes wrong
- **Someone lost their booking link**: they can get a new one at `/booking/lost` with their
  email and booking reference, or press **Email them their booking link** on their booking.
- **The admin says "Admin not connected"**: the database isn't set up yet (see README).
- **A public page shows old information**: it refreshes within a minute.

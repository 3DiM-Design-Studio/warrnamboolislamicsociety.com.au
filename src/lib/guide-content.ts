// The words of the admin guide. Short on purpose: people look at the pictures first.
import type { IconName } from "@/components/admin/icons";

export type Field = {
  label: string;
  /** What the box could look like once filled in. */
  example?: string;
  kind?: "text" | "long" | "select" | "date" | "time" | "photo" | "switch";
  /** True when the form will not save without it. */
  need?: boolean;
  /** Two small boxes can sit side by side. */
  half?: boolean;
};

export type Block =
  | { t: "p"; text: string }
  | { t: "steps"; items: string[] }
  | { t: "list"; items: string[] }
  | { t: "tip"; text: string }
  | { t: "warn"; text: string }
  | { t: "map"; id: "dashboard" | "list" }
  | { t: "legend"; items: string[] }
  | { t: "flow"; items: string[] }
  | { t: "form"; title: string; open: string; fields: Field[]; button?: string }
  | { t: "cards"; items: { icon: IconName; title: string; text: string }[] }
  | { t: "confirm"; text: string };

export type Part = { heading: string; blocks: Block[] };

export type Topic = {
  slug: string;
  title: string;
  summary: string;
  parts: Part[];
};

export type Group = { title: string; topics: Topic[] };

export const GUIDE: Group[] = [
  {
    title: "Getting started",
    topics: [
      {
        slug: "start-here",
        title: "Start here",
        summary: "Find the right place in a few seconds.",
        parts: [
          {
            heading: "I want to…",
            blocks: [
              {
                t: "cards",
                items: [
                  { icon: "posts", title: "Write news", text: "News posts" },
                  { icon: "events", title: "Add an event", text: "Events" },
                  { icon: "events", title: "Remind people about an event", text: "Events → Send reminder" },
                  { icon: "events", title: "Tell people an event changed", text: "Events → Edit → Save → Send update" },
                  { icon: "gallery", title: "Add photos", text: "Gallery" },
                  { icon: "members", title: "See who joined", text: "Members" },
                  { icon: "donations", title: "See donations", text: "Donations" },
                  { icon: "messages", title: "Read a message", text: "Messages" },
                  { icon: "newsletter", title: "See the email list", text: "Newsletter" },
                  { icon: "prayer", title: "Change an Iqamah time", text: "Prayer times" },
                  { icon: "jumuah", title: "Change the Friday time", text: "Prayer times → Jumu’ah box" },
                  { icon: "info", title: "Change phone, email or top message", text: "Website info" },
                  { icon: "info", title: "Change the FAQ questions", text: "Website info → FAQ" },
                  { icon: "team", title: "Change the committee", text: "Team" },
                  { icon: "admins", title: "Let someone log in", text: "Admin users → Add someone" },
                ],
              },
            ],
          },
          {
            heading: "The screen at a glance",
            blocks: [
              { t: "map", id: "dashboard" },
              {
                t: "legend",
                items: [
                  "Menu. Press a name to open that section.",
                  "Page title. Shows where you are.",
                  "Who is logged in.",
                  "Quick numbers. Press one to open that page.",
                  "Recent activity. The latest donations, members, messages and posts.",
                  "Today’s prayer times, with the next prayer and the Jumu’ah time.",
                  "To do. What needs your attention.",
                  "Donations for the last 6 months.",
                  "View website and Log out.",
                  "This guide button, bottom right on every page. It opens the guide for the page you are on.",
                ],
              },
            ],
          },
          {
            heading: "Log in, log out, phone",
            blocks: [
              { t: "flow", items: ["Admin address", "Email + password", "Sign in"] },
              { t: "flow", items: ["Forgot it?", "Press “Forgot your password?”", "Open the email link", "Choose a new one"] },
              { t: "flow", items: ["New here?", "Press “First time here?”", "Type your name + email", "Open the email link (or wait for approval)", "Choose a password"] },
              { t: "flow", items: ["Phone: tap ☰ (top left)", "Pick a section", "Menu closes"] },
              { t: "tip", text: "Log out when you use a shared computer. It is at the bottom of the menu. If nobody touches the page for 8 hours, you are signed out automatically." },
              { t: "tip", text: "If you see a night picture of a mosque with “This page has gone missing”, the address does not exist. Press “Back to the admin panel”. Check that the address was copied in full." },
              { t: "tip", text: "A thin green line runs across the top of the screen whenever a page is loading, and grey shapes show where the content will appear. Wait for it to finish before pressing anything." },
              { t: "tip", text: "To change your password any time, press “Change password” at the bottom of the menu." },
            ],
          },
        ],
      },
      {
        slug: "overview",
        title: "Overview",
        summary: "A summary of today. You cannot break anything here.",
        parts: [
          {
            heading: "What you see",
            blocks: [
              { t: "list", items: ["Alert bars at the top: new messages, new members, new donations, and people asking to become admins. Open that page (from the bar, the menu, or any way) and the bar disappears.", "4 number cards: donations this month, messages waiting for a reply, the next event, and newsletter subscribers. Press a card to open that page.", "Recent activity: the latest donations, members, messages, posts and events.", "Today’s prayer times with the next prayer, the Jumu’ah time and a Change button.", "To do: things to fix. “All good” means nothing to do.", "Donations for the last 6 months, month by month."] },
              { t: "tip", text: "Look at the To do box when you log in. Each line has a button that takes you straight to the fix." },
            ],
          },
          {
            heading: "Alerts",
            blocks: [
              { t: "flow", items: ["Something new arrives", "A bar and a number appear", "You open that page", "They disappear"] },
              { t: "list", items: ["New messages, new members, new donations and people asking to become admins each have an alert.", "The number sits beside that item in the menu. The bar sits at the top of Overview.", "It clears for you as soon as you open the page, by the bar, the menu, or the address. Other admins keep their own alerts.", "New alerts show up by themselves while the panel is open."] },
            ],
          },
        ],
      },
      {
        slug: "lists",
        title: "How lists work",
        summary: "Posts, Events, Members and more all work the same way.",
        parts: [
          {
            heading: "Every list looks like this",
            blocks: [
              { t: "map", id: "list" },
              {
                t: "legend",
                items: ["Search. Type a few letters.", "Filters and sorting.", "Add button. Opens a form.", "The items.", "Edit or Delete.", "Page buttons (10 per page)."],
              },
            ],
          },
          {
            heading: "Add or change",
            blocks: [
              { t: "flow", items: ["Press Add (or Edit)", "A form opens", "Fill it in", "Save"] },
              { t: "tip", text: "Cancel closes the form without saving. A red line under a box tells you what to fix." },
            ],
          },
          {
            heading: "Delete always asks first",
            blocks: [
              { t: "confirm", text: "Delete “Winter working bee”? This cannot be undone." },
              { t: "tip", text: "Not sure? Choose No, keep it. For posts and events you can also use Draft to hide them without losing them." },
            ],
          },
        ],
      },
    ],
  },
  {
    title: "Website content",
    topics: [
      {
        slug: "posts",
        title: "News posts",
        summary: "Stories on the News page and home page.",
        parts: [
          {
            heading: "Write a post",
            blocks: [
              {
                t: "form",
                title: "New post",
                open: "News posts → press New post (or Edit on a row)",
                fields: [
                  { label: "Title", example: "Eid prayer times", need: true },
                  { label: "Short summary", example: "One or two lines shown on the card" },
                  { label: "Story", kind: "long", example: "Write the full story. Use the buttons above for bold, lists and links." },
                  { label: "Photo", kind: "photo" },
                  { label: "Date", kind: "date", example: "16 Nov 2026", need: true, half: true },
                  { label: "Show on the website", kind: "switch", example: "Turn on when ready", half: true },
                  { label: "Show this post first (up to 2)", kind: "switch", example: "Pins it to the top" },
                ],
              },
              { t: "tip", text: "Leave “Show on the website” off to keep it as a draft." },
              { t: "tip", text: "On the website, the News page shows the newest story large at the top, then 6 stories at a time with page buttons at the bottom. New stories appear at the front." },
            ],
          },
        ],
      },
      {
        slug: "events",
        title: "Events",
        summary: "Add events, email subscribers, send reminders.",
        parts: [
          {
            heading: "Find an event",
            blocks: [
              { t: "list", items: ["Upcoming events are at the top, soonest first. Finished ones come after.", "Type in the search box to find an event by name, place or speaker.", "Use the filters for On website, Drafts, Cancelled or Finished, or pick a kind of event.", "Press Clear filters to see everything again."] },
              { t: "tip", text: "Clicking outside a pop-up window no longer closes it, so a half-written form is not lost by accident. Use the Cancel button or the Escape key to close it." },
            ],
          },
          {
            heading: "Add an event",
            blocks: [
              {
                t: "form",
                title: "Add event",
                open: "Events → press Add event (or Edit on a row)",
                fields: [
                  { label: "What kind of event is it?", kind: "select", example: "Sermon", need: true },
                  { label: "Event name", example: "Friday Evening Sermon", need: true },
                  { label: "Speaker or teacher", example: "Moulavi Ahmed" },
                  { label: "Short description", example: "Shown on the event card" },
                  { label: "Full description", kind: "long" },
                  { label: "Event picture", kind: "photo" },
                  { label: "Starts: date", kind: "date", example: "20 Nov 2026", need: true, half: true },
                  { label: "Starts: time", kind: "time", example: "6:00 PM", need: true, half: true },
                  { label: "Ends: date", kind: "date", half: true },
                  { label: "Ends: time", kind: "time", half: true },
                  { label: "Where", example: "Masjid hall" },
                  { label: "Map link", example: "Paste the Google Maps link" },
                  { label: "Who is it for?", example: "Everyone" },
                  { label: "Special notes", kind: "long", example: "Bring a dish" },
                  { label: "Show on the website?", kind: "select", example: "Yes, show it", need: true },
                  { label: "Email the newsletter subscribers", kind: "switch", example: "On for a new event" },
                ],
              },
              { t: "tip", text: "Ends date and time go together: fill in both, or leave both empty. The speaker box only shows for Sermon, Lecture, Quran class and Youth." },
            ],
          },
          {
            heading: "Email the subscribers",
            blocks: [
              { t: "flow", items: ["Switch on “Email subscribers”", "Save", "The whole Newsletter list gets an email"] },
              { t: "tip", text: "Event emails go to the Newsletter list only. People who joined as members are on that list only if they ticked “Email me about events and news”." },
              { t: "warn", text: "The announcement goes out once per event. Check the date and time first." },
            ],
          },
          {
            heading: "Send a reminder",
            blocks: [
              { t: "flow", items: ["Events", "Send reminder", "Yes, send it"] },
              { t: "list", items: ["1 reminder per day, until the event ends.", "The button turns grey (“Reminder sent today”) until tomorrow.", "Not on the day you announced it. Try tomorrow."] },
            ],
          },
          {
            heading: "Changed something? Send an update",
            blocks: [
              { t: "flow", items: ["Edit the name, date, time or place (or set it to Cancelled)", "Save", "A gold “Changed” tag and a Send update button appear", "Press Send update", "Yes, send it"] },
              { t: "list", items: ["Only appears if subscribers were already emailed about the event.", "Works any time, even if a reminder went out today.", "A cancelled event sends a “Cancelled” email instead.", "Changing only the description, picture or notes does not need an update."] },
            ],
          },
          {
            heading: "Show on the website?",
            blocks: [{ t: "list", items: ["Yes, show it: visible to everyone.", "Draft: hidden while you finish.", "Cancelled: the page says it is cancelled. Links in old emails still open it."] }],
          },
        ],
      },
      {
        slug: "gallery",
        title: "Gallery",
        summary: "Photos of the community, shown on the Gallery page and on the Home page.",
        parts: [
          {
            heading: "Add photos",
            blocks: [
              { t: "flow", items: ["Gallery", "Add photos", "Pick one or many pictures", "Add a short caption if you like", "Save"] },
              {
                t: "form",
                title: "Add photos",
                open: "Gallery → press Add photos",
                button: "Save photos",
                fields: [
                  { label: "Album", kind: "select", example: "Friday prayer", need: true },
                  { label: "Date of the photos", kind: "date", example: "Optional" },
                  { label: "Show these photos on the Home page", kind: "switch", example: "Turn on for your best photos" },
                  { label: "Photos", kind: "photo", need: true },
                  { label: "Caption for each photo (optional)", example: "Friday prayer in the musallah" },
                ],
              },
              { t: "warn", text: "Only upload photos that the people in them have agreed to share. Be careful with photos of children. Do not add private occasions, such as a funeral, without the family’s written permission." },
              { t: "tip", text: "You can pick many pictures at once, up to 40. They are made the right size for the website for you, and hidden details such as where a photo was taken are removed. Pictures from an iPhone that will not upload can be saved as JPEG first." },
              { t: "tip", text: "A caption is optional, but a short one is a good idea. It is shown under the photo and read out for people who cannot see the picture, so say what is in it. A photo without a caption still works." },
            ],
          },
          {
            heading: "The Home page and hiding photos",
            blocks: [
              {
                t: "list",
                items: [
                  "The Home page shows up to 5 photos in a neat block. Turn on “Show on the Home page” for the photos you want there. If none are turned on, Home shows the 5 newest photos.",
                  "Hide takes a photo off the website straight away without deleting it. Press Show to put it back. Use this if someone asks for a photo to come down.",
                  "Edit changes the caption, album, date and the two switches. To change the picture itself, delete it and add it again.",
                  "Delete asks Yes or No first and cannot be undone.",
                  "Visitors can filter the Gallery page by album: Friday prayer, Iftar, Eid, Lectures and Community.",
                  "The Gallery page shows 15 photos first, and a “Show more photos” button adds 15 more each time.",
                ],
              },
            ],
          },
        ],
      },
      {
        slug: "team",
        title: "Team",
        summary: "The committee shown on the About page.",
        parts: [
          {
            heading: "Add a person",
            blocks: [
              {
                t: "form",
                title: "Add person",
                open: "Team → press Add person (or Edit)",
                fields: [
                  { label: "Name", example: "Abdul Rahman", need: true },
                  { label: "Role", example: "President", need: true },
                  { label: "Photo", kind: "photo" },
                ],
              },
              { t: "tip", text: "Use the up and down arrows beside each person to change the order on the website." },
            ],
          },
        ],
      },
    ],
  },
  {
    title: "People and money",
    topics: [
      {
        slug: "members",
        title: "Members",
        summary: "Everyone who joined on the website, or who you added.",
        parts: [
          {
            heading: "How people appear",
            blocks: [
              { t: "flow", items: ["Visitor fills the Membership form", "They appear here", "Nothing to approve"] },
              { t: "tip", text: "A member is saved as soon as their payment goes through, even if they close the page straight after paying. Long lists (over 1,000 people) now load in full." },
              { t: "tip", text: "The form has a box “Email me about events and news”. If a member ticks it, their email also joins the Newsletter list after they pay, so they get event emails, reminders and updates with an Unsubscribe link. If their email is already on the list, the form says “You are already subscribed” instead. Members who do not tick it are not emailed." },
              { t: "tip", text: "Membership starts from $5. The member chooses the amount. Use the suburb filter and the sort choice above the list to find people. A bar on Overview and a number beside Members show new joiners until you open this page." },
            ],
          },
          {
            heading: "Add or fix a member",
            blocks: [
              {
                t: "form",
                title: "Add member",
                open: "Members → press Add member (or Edit on a row)",
                fields: [
                  { label: "First name", example: "Ali", need: true, half: true },
                  { label: "Last name", example: "Khan", need: true, half: true },
                  { label: "Email", example: "ali@example.com", need: true, half: true },
                  { label: "Phone", example: "0412 345 678", half: true },
                  { label: "Street address", example: "12 Main Street" },
                  { label: "Suburb", example: "Warrnambool", half: true },
                  { label: "Postcode", example: "3280", half: true },
                  { label: "Spouse", example: "Aisha" },
                  { label: "Children", example: "Separate with ; like Ali; Aisha" },
                ],
              },
            ],
          },
        ],
      },
      {
        slug: "donations",
        title: "Donations",
        summary: "A record of gifts made on the Donate page.",
        parts: [
          {
            heading: "How it works",
            blocks: [
              { t: "flow", items: ["Visitor donates on the website", "Payment goes through", "A line appears here"] },
              { t: "list", items: ["Top cards: total, this month, monthly givers.", "View opens the full details: phone, email, dedication.", "Anonymous: never show this name in public.", "Receipt wanted: the donor is emailed a thank-you receipt automatically. You do not need to send one."] },
              { t: "flow", items: ["Donations", "Download report", "Choose the month (or all months)", "Download report", "Open the Excel file"] },
              { t: "list", items: ["The report is an Excel file in the society’s colours with the logo.", "Sheet 1, Summary: total received, number of gifts, average and largest gift, one-time and monthly gifts, how this month compares with last month, and the last six months. It has no personal details, so you can show it to the community.", "Sheet 2, Donations: every gift with its date, donor, type and amount, and a total. Anonymous donors show as Anonymous.", "Sheet 3, Private details: emails, phone numbers and receipt choices. For the committee only. Do not share it."] },
              { t: "tip", text: "At the start of each month, download last month’s report. Pick that month, press Download report, and open the Summary sheet." },
              { t: "warn", text: "Delete only removes the line here. It does not refund money. Refunds are done in Stripe." },
              { t: "list", items: ["Refunded or Part refunded: you gave money back in Stripe. The tag appears by itself, and the totals and the Excel report count only what you kept.", "Bank dispute: the donor’s bank asked for the money back. Look at it in Stripe within a few days. The tag goes away if you win.", "Card problem: a monthly payment failed (for example the card expired). Stripe tries again by itself. If it keeps failing the gift stops, and the tag changes to Stopped. You may want to email the donor."] },
            ],
          },
          {
            heading: "Stop (cancel or remove) a monthly gift",
            blocks: [
              { t: "p", text: "A monthly donor is charged by Stripe every month on its own. It carries on until it is stopped. Deleting the line in the list does NOT stop it." },
              { t: "steps", items: ["Open Donations.", "Choose “Monthly only” in the type filter, and search for the donor’s name or email.", "Press Stop monthly gift on any of their lines.", "Press Yes, stop it."] },
              { t: "list", items: ["No more payments are taken, from that moment.", "Their lines stay in the list, with a grey “Stopped” tag, so your totals stay right.", "The donor is emailed to say it has stopped.", "The button disappears once it is stopped."] },
              { t: "tip", text: "Donors can also stop it themselves. Every monthly receipt has a “Manage or stop my monthly gift” button (when the Stripe portal link is set up). When they use it, the line here turns to Stopped by itself." },
              { t: "warn", text: "If the line has no Stop monthly gift button, it was made before monthly plans were tracked. Stop it in Stripe instead: Customers, open the donor, open the subscription, Cancel subscription." },
            ],
          },
        ],
      },
      {
        slug: "messages",
        title: "Messages",
        summary: "Notes sent through the Contact page.",
        parts: [
          {
            heading: "Read and reply",
            blocks: [
              { t: "flow", items: ["Press Read (it is marked Read, and the alert clears)", "Reply by email", "Mark as replied"] },
              { t: "tip", text: "A number beside Messages in the menu and a bar on Overview show new messages. Both disappear as soon as you open the Messages page. “Not replied” tags stay until you press Mark as replied." },
            ],
          },
        ],
      },
      {
        slug: "newsletter",
        title: "Newsletter",
        summary: "Emails collected from the website footer and the Membership form.",
        parts: [
          {
            heading: "How it works",
            blocks: [
              { t: "flow", items: ["Visitor types email in the footer", "They get an email with a confirm button", "They press it", "They appear here as Subscribed"] },
              { t: "p", text: "Someone who only typed their email shows as “Waiting to confirm”. They get no emails until they press the button, so nobody can be signed up by someone else. A member who ticks the box on the Membership form is added straight away." },
              { t: "list", items: ["After signing up in the footer, a visitor sees a “Please check your email” page. If they do not see the email, ask them to check spam.", "Unsubscribe stops emails to that person. Subscribe again brings them back.", "Delete removes the email completely.", "Download spreadsheet saves an Excel file with a summary page and the full list of emails. It follows the filter you picked (all, subscribed or unsubscribed). People still waiting to confirm are left out. The emails are private, so keep the file in the committee.", "Every email has an Unsubscribe link. Those people are marked here automatically."] },
            ],
          },
        ],
      },
    ],
  },
  {
    title: "Settings",
    topics: [
      {
        slug: "prayer",
        title: "Prayer times",
        summary: "Azan comes from the timetable. You choose the Iqamah and the Friday Jumu’ah time.",
        parts: [
          {
            heading: "Iqamah times",
            blocks: [
              {
                t: "form",
                title: "Iqamah times",
                open: "Prayer times (the form is on the page itself)",
                button: "Save",
                fields: [
                  { label: "Each prayer: type", kind: "select", example: "Minutes after Azan", need: true, half: true },
                  { label: "Minutes or time", example: "10 minutes, or 1:30 PM", need: true, half: true },
                  { label: "Show Iqamah times on the website", kind: "switch", example: "Keep off until checked" },
                ],
              },
              { t: "tip", text: "The Preview for today updates as you type, before you save." },
            ],
          },
          {
            heading: "Ramadan",
            blocks: [
              {
                t: "form",
                title: "Ramadan",
                open: "Prayer times → Ramadan box → press Add",
                fields: [
                  { label: "Name", example: "Ramadan", need: true },
                  { label: "First day", kind: "date", need: true, half: true },
                  { label: "Last day", kind: "date", need: true, half: true },
                  { label: "Isha Iqamah", kind: "time", example: "9:15 PM", need: true, half: true },
                  { label: "Taraweeh", kind: "time", example: "9:45 PM", need: true, half: true },
                ],
              },
              { t: "tip", text: "The website uses these times on those days, then goes back to normal by itself." },
            ],
          },
          {
            heading: "Jumu’ah time (Friday)",
            blocks: [
              {
                t: "form",
                title: "Add season",
                open: "Prayer times → Jumu’ah time by season box (under Preview for today) → press Add season (or Edit)",
                fields: [
                  { label: "Name", example: "Autumn and winter", need: true },
                  { label: "From (month + day)", example: "April 1", need: true, half: true },
                  { label: "Until (month + day)", example: "September 30", need: true, half: true },
                  { label: "Jumu’ah time", kind: "time", example: "12:30 PM", need: true },
                ],
              },
              { t: "warn", text: "Every day of the year needs exactly one season. If days are missing or overlap, a red note appears." },
              { t: "tip", text: "Seasons repeat every year. The website switches by itself when a new season starts." },
            ],
          },
        ],
      },
      {
        slug: "info",
        title: "Website info",
        summary: "Phone, email, Facebook, WhatsApp, the top message and the FAQ questions.",
        parts: [
          {
            heading: "The form",
            blocks: [
              {
                t: "form",
                title: "Website info",
                open: "Website info (the form is on the page itself)",
                button: "Save",
                fields: [
                  { label: "Phone numbers", kind: "long", example: "One number on each line", need: true },
                  { label: "Email", example: "info@example.com", need: true },
                  { label: "Facebook page link", example: "https://www.facebook.com/yourpage" },
                  { label: "WhatsApp group link", example: "https://chat.whatsapp.com/..." },
                  { label: "Message at the top of the website", example: "Eid prayer is at 8:30 AM" },
                  { label: "Show this message", kind: "switch", example: "Turn off when it is old news" },
                ],
              },
            ],
          },
          {
            heading: "Visit counting notice",
            blocks: [
              { t: "tip", text: "New visitors see a small notice asking if we may count visits with Google Analytics. Counting starts only if they press “Yes, that is fine”. It never runs inside this admin panel. Visitors can change their choice at any time on the Cookie policy page, or with “Cookie settings” at the bottom of every page." },
              { t: "tip", text: "The Facebook and WhatsApp links appear in the footer (the WhatsApp one also appears as a QR code that people can scan with their phone), on the Contact page, on the News page and after someone joins as a member. Leave a box empty and that button is simply not shown. If the WhatsApp link stops working (for example the group admin reset it), paste the new one here and press Save." },
            ],
          },
          {
            heading: "Frequently asked questions",
            blocks: [
              { t: "flow", items: ["Website info", "Scroll to “Frequently asked questions”", "Add question (or Edit)", "Save"] },
              {
                t: "form",
                title: "Add question",
                open: "Website info → scroll down → press Add question beside Home page or Donate page",
                fields: [
                  { label: "Question", example: "Who can attend?", need: true },
                  { label: "Answer", kind: "long", example: "Everyone. We welcome people of all backgrounds.", need: true },
                ],
              },
              { t: "list", items: ["There are two lists: one for the Home page and one for the Donate page.", "Use the up and down arrows to change the order the website shows them in.", "Delete asks Yes or No first.", "An empty list hides the whole question section on that page.", "Changes show on the website straight away."] },
            ],
          },
        ],
      },
      {
        slug: "admins",
        title: "Admin users",
        summary: "Who can log in. Two ways to join: you add them, or they ask.",
        parts: [
          {
            heading: "Add an admin",
            blocks: [
              {
                t: "form",
                title: "Add someone to the admin list",
                open: "Admin users → press Add someone",
                fields: [{ label: "Email", example: "newadmin@example.com", need: true }],
              },
              { t: "flow", items: ["You add their email", "They get an email straight away", "Open the link", "Choose a password"] },
              { t: "warn", text: "Admins can change and delete everything. Only add people you trust." },
            ],
          },
          {
            heading: "When someone asks to join",
            blocks: [
              { t: "flow", items: ["They press “First time here?” on the sign-in page", "A yellow alert shows on your Overview page", "You open Admin users and press Approve (or Deny)", "They get the email link"] },
              { t: "tip", text: "The alert on Overview and the number beside Admin users disappear as soon as you open Admin users. The request stays in the box until you press Approve or Deny. Press Deny if you do not know them." },
            ],
          },
          {
            heading: "Link missing or too old?",
            blocks: [
              { t: "flow", items: ["Admin users", "Press “Send link” beside their name", "They open the new email"] },
              { t: "tip", text: "The link works once and lasts 1 hour. Check spam if it is slow. To remove someone, press Remove, then Yes, remove." },
            ],
          },
        ],
      },
    ],
  },
  {
    title: "Help",
    topics: [
      {
        slug: "faq",
        title: "Quick fixes",
        summary: "Common problems and what to do.",
        parts: [
          {
            heading: "Saved, but not on the website",
            blocks: [{ t: "list", items: ["“Show on the website” must be on.", "Events must be in the future.", "Refresh the website page."] }],
          },
          {
            heading: "I forgot my password",
            blocks: [
              { t: "flow", items: ["Sign-in page", "Forgot your password?", "Type your email", "Open the link", "Choose a new password"] },
              { t: "tip", text: "The link works once. If it says “expired”, ask for a new one." },
            ],
          },
          {
            heading: "A bar or number will not go away",
            blocks: [
              { t: "list", items: ["Open the page it points to (Messages, Members, Donations or Admin users). It clears for you.", "If it comes back, something new arrived since you looked.", "Another admin's alerts are separate from yours."] },
            ],
          },
          {
            heading: "A red message under a box",
            blocks: [{ t: "p", text: "It says exactly what to fix. Fix it and press Save again." }],
          },
          {
            heading: "A subscriber did not get the email",
            blocks: [{ t: "list", items: ["Ask them to check spam or junk.", "Check they are on the Newsletter list and not unsubscribed."] }],
          },
          {
            heading: "Deleted by mistake",
            blocks: [{ t: "p", text: "It cannot be brought back from the panel. Tell the person who looks after the website straight away." }],
          },
        ],
      },
    ],
  },
];

export const ALL_TOPICS = GUIDE.flatMap((g) => g.topics);

export function topicBySlug(slug?: string | null) {
  return ALL_TOPICS.find((t) => t.slug === slug) ?? ALL_TOPICS[0];
}

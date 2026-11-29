import "server-only";
import { getSettings } from "@/lib/settings";

/**
 * Built-in text for the legal pages. It describes what this software really
 * does. The admin can replace any page with their own text in Admin > Site pages.
 */
export type LegalPage = "privacy" | "terms" | "cookies";

const MISSING = "_[not filled in yet]_";

export async function getLegalPage(page: LegalPage) {
  const s = await getSettings(["operatorName", "operatorAddress", "contactEmail", "privacyText", "termsText", "cookiesText"]);
  const custom = { privacy: s.privacyText, terms: s.termsText, cookies: s.cookiesText }[page];
  const details = {
    name: s.operatorName || MISSING,
    address: s.operatorAddress || MISSING,
    email: s.contactEmail || MISSING,
  };
  return {
    title: { privacy: "Privacy policy", terms: "Terms of use", cookies: "Cookies" }[page],
    markdown: custom || { privacy: privacyText, terms: termsText, cookies: cookiesText }[page](details),
    isCustom: !!custom,
    detailsMissing: !s.operatorName || !s.operatorAddress || !s.contactEmail,
  };
}

type Details = { name: string; address: string; email: string };

export const privacyText = ({ name, address, email }: Details) => `
This page explains what personal data PoliPath keeps about you, why, and what you can do about it.

## Who is responsible

PoliPath is run by **${name}**, ${address} (the "data controller"). For any question about your data, write to ${email} or use the [contact page](/contact).

PoliPath is an independent study platform. It is not affiliated with Politecnico di Torino.

## What we keep and why

| Data | Why we keep it | Legal basis (GDPR) |
| --- | --- | --- |
| Your name, email address and password (the password is stored only as a one-way hash, which we cannot read) | To create your account and let you sign in | Performing our agreement with you (Art. 6(1)(b)) |
| Your programme and year of study, if you choose to give them | To show you the right courses and forum | Performing our agreement with you |
| The courses you follow, lessons you complete, your quiz answers and scores | To show your progress and results to you and to the teachers of that course | Performing our agreement with you |
| Forum threads, replies and votes you post | To run the community. Posts are visible to other members together with your name | Performing our agreement with you |
| Messages you send through the contact form or a teaching application | To answer you | Our legitimate interest in answering requests (Art. 6(1)(f)) |
| Technical data: your IP address is used for a short time to stop repeated sign-in attempts, and may appear in server logs | To keep the site secure | Our legitimate interest in security (Art. 6(1)(f)) |

We do not use analytics or advertising, we do not build profiles, and we never sell or rent your data.

## Emails

We send only service emails: the link to confirm your address, the link to choose a new password, and answers to your messages or applications. There is no newsletter.

## Who else receives data

- **Hosting**: the site and its database run on a rented server. The hosting company stores the data for us and acts on our instructions.
- **Email delivery**: service emails are passed to an email delivery company so they reach your inbox.
- **Videos**: some lessons include a video hosted by YouTube or Vimeo. Nothing is loaded from them until you press play. When you do, that company receives your IP address and may set its own cookies under its own privacy policy.

If any of these companies processes data outside the European Economic Area, this happens under the safeguards the GDPR requires, such as the European Commission's standard contractual clauses.

## How long we keep it

We keep your account data for as long as you have an account. When you delete your account, your profile, course progress, quiz results and applications are deleted straight away. Your forum posts stay so that conversations still make sense, but they are no longer linked to your name. Contact messages are deleted once they are no longer needed. Backups are overwritten on a regular schedule.

## Your rights

Under the GDPR you can ask to see your data, correct it, delete it, restrict or object to its use, and receive a copy in a common format. On the site you can do most of this yourself:

- **Correct**: change your details on the [My account](/account) page.
- **Copy**: download all your data from the [My account](/account) page.
- **Delete**: delete your account on the [My account](/account) page.

For anything else, write to ${email}. You also have the right to complain to your data protection authority. In Italy this is the Garante per la protezione dei dati personali ([garanteprivacy.it](https://www.garanteprivacy.it)).

## Age

PoliPath is made for university students. You must be at least 16 years old to create an account.

## Cookies

See the [cookies page](/cookies).

## Changes

If we change this policy in an important way, we will say so on the site before the change applies.
`;

export const termsText = ({ name, address, email }: Details) => `
These terms apply when you use PoliPath. By creating an account you agree to them.

## Who we are

PoliPath is run by **${name}**, ${address}. Contact: ${email} or the [contact page](/contact).

PoliPath is an independent study platform made to help students. It is **not affiliated with, endorsed by or run by Politecnico di Torino**. Official information about programmes, exams and deadlines always comes from the university. If something here differs from what the university says, the university is right.

## Your account

- Give your real name and an email address you can read.
- Keep your password to yourself. You are responsible for what happens in your account.
- One account per person. You must be at least 16 years old.
- You can delete your account at any time on the My account page.

## Using the courses

Lessons, files, videos and quizzes are for your personal study. Do not copy, resell, publish or share them outside the platform without written permission from us or from the teacher who made them.

The material is prepared with care, but it is study help, not official university teaching. We do not promise that it is complete or free of mistakes, and we do not promise any exam result.

## Community rules

In the forums, and anywhere else you can post:

- Be respectful. No insults, harassment, hate speech or threats.
- Do not post anything illegal, and do not post other people's private information.
- Do not post exam papers, paid books or other material you have no right to share.
- Do not cheat or help others cheat in exams or graded university work.
- No advertising or spam.

Moderators may hide or remove posts and may suspend accounts that break these rules. You can report a post with the "Report" button.

## What you post

You keep the rights to what you write or upload. You give us permission to show it on the platform for as long as it stays there. If you delete your account, your forum posts stay but are no longer shown with your name.

## Teachers

Members who are accepted as teachers are responsible for the material they publish and must have the right to use everything they upload.

## Availability and changes

We try to keep the platform working at all times but cannot guarantee it. We may change, add or remove features and courses. If we ever introduce paid features, we will show the price and conditions clearly before you buy anything.

## Liability

To the extent the law allows, we are not liable for indirect losses or for decisions you make based on the material here. Nothing in these terms limits rights that consumers have by law.

## Changes to these terms

We may update these terms. If a change is important, we will tell you on the site before it applies.

## Law

These terms follow the law of the country where the operator named above is established. If you are a consumer, you also keep the protection of the mandatory laws of the country where you live.
`;

export const cookiesText = ({ email }: Details) => `
PoliPath uses as few cookies as possible. There are no advertising cookies and no analytics cookies, so there is nothing you need to accept or refuse.

## What is stored in your browser

| Name | Type | What it does | How long |
| --- | --- | --- | --- |
| \`pp_session\` | Cookie, strictly necessary | Keeps you signed in after you log in. It holds a random code, not your name or password | 30 days, or until you sign out |
| \`pp_cookie_notice\` | Browser storage, strictly necessary | Remembers that you closed the cookie notice so it does not appear again | Until you clear your browser data |

Strictly necessary cookies do not need consent under EU rules, which is why there is no "accept" button.

## Videos from YouTube and Vimeo

Some lessons include a video hosted by YouTube or Vimeo. The video is loaded only after you press play. From that moment the video company may set its own cookies, under its own policy. If you do not press play, nothing is loaded from them.

## Removing cookies

You can delete cookies in your browser settings at any time. If you delete \`pp_session\` you are simply signed out.

Questions: ${email} or the [contact page](/contact).
`;

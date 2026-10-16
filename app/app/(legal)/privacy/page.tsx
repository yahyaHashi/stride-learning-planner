import type { Metadata } from 'next';
import Link from 'next/link';
import { legalPolicy, minimumAge } from '@/lib/legal-policy';
import { PolicyContents } from '../contents';

export const metadata: Metadata = { title: 'Privacy Policy' };

export default function PrivacyPage() {
  return <article>
    <h1>Privacy Policy</h1>
    <p>Stride helps you plan learning, record your progress and study with others. This policy explains what information we use, who can see it and how to contact us about it.</p>
    <p>Stride is an independent project operated by {legalPolicy.operatorName}, who is responsible for the personal information described in this policy. You can contact the operator using the email below.</p>
    <PolicyContents items={[
      ['information', 'Information we use'], ['purposes', 'Why we use it'],
      ['visibility', 'Who can see it'], ['providers', 'Service providers'],
      ['storage', 'Cookies and storage'], ['retention', 'Retention'],
      ['choices', 'Your choices'], ['age', 'Age requirement'], ['security', 'Security'], ['updates', 'Changes'], ['contact', 'Contact'],
    ]} />
    <h2 id="information">Information we use</h2>
    <ul>
      <li><strong>Account details.</strong> Your email and sign-in information are processed through Supabase Auth. Google sign-in requests your basic profile and email; it does not request your Gmail messages, Drive files or learning-platform accounts. Stride does not ask for your Google password.</li>
      <li><strong>Your profile.</strong> The display name, biography, interests and optional photo you provide.</li>
      <li><strong>Your learning.</strong> Course names and links, goals, timezone, study preferences, planned sessions, saved minutes, completed units and reflections.</li>
      <li><strong>Community activity.</strong> Study-group membership, invitation links, posts, replies, shared resources, bookmarks and group study plans.</li>
      <li><strong>Requests and diagnostics.</strong> Information you include when contacting support, and technical information processed by our hosting/authentication providers, such as IP address, browser information, request times and error or security logs.</li>
    </ul>
    <h2 id="purposes">Why we use it</h2>
    <p>We use this information to create and secure your account, save your learning records, calculate progress and rankings, operate study groups, display in-app notifications, respond to requests and investigate failures or abuse. A planned or expired session does not create earned study credit.</p>
    <p>Where a legal basis is required, we rely on providing the service you request for account and learning features, our legitimate interests in protecting the service and addressing abuse for security/moderation, and legal obligations where they apply. Where a separate use requires consent, we request it. Account sign-in information is needed to use the workspace; optional profile details and community contributions are your choice.</p>
    <p>Progress, XP and rankings are calculated automatically from saved learning records. They are learning indicators and are not used by Stride to make decisions with legal or similarly significant effects.</p>
    <p>We do not sell your personal learning records or use them for behavioural advertising. This release has no advertising service or optional marketing analytics integrated into the app.</p>
    <h2 id="visibility">Who can see it</h2>
    <p><strong>Personal learning records are private to your account.</strong> Other learners cannot browse your personal courses, goals, timezone, detailed session history or private reflections.</p>
    <p><strong>Community-facing information is shared.</strong> Signed-in learners can view your display name, biography and interests. Ranking participation is optional. If you choose Join rankings, other signed-in learners can see your display name, total XP and field standings. Leaving rankings stops that ranking display; it does not delete your private learning records. Your account email is not included in the learner-profile lookup. Choosing a private study group does not make these community-facing profile fields private.</p>
    <p><strong>Study groups have their own access rules.</strong> Signed-in learners can discover public groups. Group posts, resources and plans are available to members. A person with an invitation link can see the group information needed to decide whether to join. Leaving a group does not automatically delete contributions you already shared.</p>
    <p>Your uploaded profile photo is currently available through your own account’s photo endpoint. Optional biography and resource fields should not contain sensitive information or another person’s private details.</p>
    <p>The operator may access records when needed to provide support, investigate abuse, maintain the service or meet a legal obligation. Information may be disclosed when required by law or necessary to address a credible security incident. We do not give other learners access to your private account records for these purposes.</p>
    <h2 id="providers">Service providers and international processing</h2>
    <p>Supabase provides authentication, the database and file storage. Vercel hosts Stride. Google processes sign-in when you choose that option. These providers process information needed to deliver their services; their infrastructure and support operations can involve countries outside your own.</p>
    <p>Learn about their practices in the <a href="https://supabase.com/privacy">Supabase Privacy Policy</a>, <a href="https://vercel.com/legal/privacy-notice">Vercel Privacy Notice</a> and <a href="https://policies.google.com/privacy">Google Privacy Policy</a>. Those notices explain provider practices; this policy explains Stride’s use of your learning information.</p>
    <p>Course links open independent learning platforms. Stride does not control their content or privacy practices. Opening a link is your choice and the destination’s own terms apply.</p>
    <p>Helpful marks are stored to recognize useful contributions and prevent duplicate credit. XP awards retain their source, credited day, scoring settings and correction history. Study records and raw award details remain private; group standings are available only to members of that group.</p>
    <h2 id="storage">Cookies and browser storage</h2>
    <p>Authentication cookies keep you signed in and protect the sign-in flow. Browser storage remembers interface choices and an unfinished study timer. These features support the service rather than advertising. Blocking this storage can prevent sign-in or draft recovery.</p>
    <p>Use Log out on shared devices. Signing out ends your Stride session on that device; it does not delete your cloud learning records or necessarily sign you out of Google. Your browser may separately offer to save passwords under its own settings.</p>
    <h2 id="retention">How long information is kept</h2>
    <p>Account and learning records remain stored while you keep them in Stride. There is currently no automatic inactivity-deletion schedule. Archiving a course preserves its history; it does not delete the underlying records.</p>
    <p>You can request account closure or deletion using the contact below. Requests are reviewed manually after ownership is verified. Deleting an account can also affect its authored contributions and groups it owns, so we explain that scope before making an irreversible change.</p>
    <p>Some security or request-handling records may need to be kept for a legal obligation or a specific unresolved dispute. If a requested deletion is limited, we explain the reason. Provider backups, caches and operational logs follow their own retention cycles; removing live records does not imply that every backup is erased immediately.</p>
    <h2 id="choices">Your choices and requests</h2>
    <p>You can edit your profile, manage your courses and plans, and change in-app notification preferences in Settings. You can stop sharing optional biography details and choose what you contribute to a study group.</p>
    <p>To request a copy, correction or deletion of your information, or to raise a privacy concern, email <a href={`mailto:${legalPolicy.supportEmail}`}>{legalPolicy.supportEmail}</a>, preferably from your account email. Describe the request without sending a password, verification code or identity document. We verify account ownership before disclosing or changing private records. There is currently no self-service account deletion or export button.</p>
    <p>Depending on where you live, applicable law may give you additional rights, including rights to object to or restrict certain processing, withdraw consent where consent is the basis, or complain to a data-protection authority. We review requests under the applicable rules and explain any limits or identity checks needed to respond.</p>
    <h2 id="age">Age requirement</h2>
    <p>Stride’s current release is for learners aged {minimumAge} or older. We do not offer accounts for children. If you believe someone under {minimumAge} has created an account, contact us so we can investigate and handle the account and its information appropriately.</p>
    <h2 id="security">Keeping information safe</h2>
    <p>Stride uses HTTPS, authentication, account-ownership rules and restricted file access. No online service can guarantee complete security. Keep sign-in details private and report suspected account misuse to the contact below. Do not upload sensitive medical, financial or identity documents into study resources.</p>
    <h2 id="updates">Changes to this policy</h2>
    <p>We update the effective date and version when this policy changes. Material changes will be identified on the service before they take effect, with any additional notice or permission required by applicable law. This policy does not remove privacy rights that the law gives you.</p>
    <p>Read the <Link href="/terms">Terms of Use</Link> for account and community rules.</p>
  </article>;
}

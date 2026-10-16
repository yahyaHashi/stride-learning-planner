import type { Metadata } from 'next';
import Link from 'next/link';
import { legalPolicy, minimumAge } from '@/lib/legal-policy';
import { PolicyContents } from '../contents';

export const metadata: Metadata = { title: 'Terms of Use' };

export default function TermsPage() {
  return <article>
    <h1>Terms of Use</h1>
    <p>These terms cover your use of Stride at <a href={legalPolicy.siteURL}>{legalPolicy.siteURL}</a>, including its personal learning workspace and study groups. By creating an account or using Stride, you agree to these rules. The <Link href="/privacy">Privacy Policy</Link> explains how information is handled.</p>
    <p>Stride is an independent project operated by {legalPolicy.operatorName}. Contact details are provided below.</p>
    <PolicyContents items={[
      ['eligibility', 'Who can join'], ['account', 'Your account'], ['learning', 'Learning records'], ['content', 'Your contributions'],
      ['conduct', 'Community rules'], ['reports', 'Reports and moderation'], ['platforms', 'External platforms'],
      ['availability', 'Availability and costs'], ['closure', 'Closing your account'],
      ['rights', 'Your legal rights'], ['updates', 'Changes'], ['contact', 'Contact'],
    ]} />
    <h2 id="eligibility">Who can join</h2>
    <p>You must be at least {minimumAge} years old and legally able to agree to these terms to create or use a Stride account. This release is intended for adults; it does not offer accounts for children through a parent or guardian.</p>
    <h2 id="account">Your account</h2>
    <p>Use an email or Google account you control, provide accurate information and keep access secure. Do not impersonate another person, share sign-in credentials or use another learner’s account without permission. You are responsible for the activity you choose to submit through your account.</p>
    <p>Contact support if you believe someone else has accessed your account. We may need to verify ownership before helping with access, disclosure or deletion requests. Never send us a password or verification code.</p>
    <p>Joining rankings is optional. The current rules give 5 XP per confirmed module, 5 XP for one daily study target, 8 XP for a contribution marked Helpful by another group member, and 15 XP once for the first five consecutive study days. Logged units are not independent module verification. Duplicate, removed or corrected evidence may change the associated award. The in-app rules explain study-day eligibility, period boundaries and the transition from previous scoring rules.</p>
    <h2 id="learning">Learning records and progress</h2>
    <p>Stride helps you plan sessions and record learning. You choose the study minutes, completed units and reflections you save. A timer does not verify attendance or mastery. Planned or expired sessions earn no learning credit automatically.</p>
    <p>XP, rankings and streaks are motivational indicators. They are not academic credentials, proof of professional ability or certificates from a learning platform. Do not falsify records or manipulate rankings.</p>
    <h2 id="content">Your contributions</h2>
    <p>You keep ownership of the content you contribute. You give Stride permission to store, process and display it as needed to operate the features you use, including showing shared posts, replies, resources and plans to the relevant study-group members. This permission does not transfer ownership of your content.</p>
    <p>Share only content you own or have permission to use. Check that a file or link can lawfully be shared, and avoid sharing paid course materials without the rights holder’s permission. Group members may keep their own copies of material you have shared; Stride cannot recall copies outside the service.</p>
    <h2 id="conduct">Community rules</h2>
    <ul>
      <li>Be respectful. Do not harass, threaten, discriminate against or expose private information about others.</li>
      <li>Keep contributions relevant to learning. Do not send spam, scams, deceptive promotions or phishing links.</li>
      <li>Do not upload harmful files, unlawfully copy materials or encourage illegal activity.</li>
      <li>Do not bypass access controls, misuse invitation links, scrape private records or attempt to disrupt the service.</li>
    </ul>
    <h2 id="reports">Reports, moderation and review</h2>
    <p>Group owners manage membership and group settings using the available controls. To report harmful content, infringement or a safety issue, email <a href={`mailto:${legalPolicy.supportEmail}`}>{legalPolicy.supportEmail}</a> with a link to the relevant item and a short explanation. Do not attach unnecessary private information.</p>
    <p>The operator reviews reports manually and may remove content or restrict access to address abuse, a credible security risk or a legal requirement. Where appropriate, we explain the action and allow the affected learner to contact support for review. We do not promise continuous monitoring or an immediate response to every report. For an immediate safety emergency, contact the relevant local emergency service.</p>
    <h2 id="platforms">External learning platforms</h2>
    <p>Stride does not enroll you in external courses, unlock paid materials or issue another platform’s certificates. Stride is an independent workspace; naming a learning platform does not imply its endorsement or a partnership.</p>
    <p>Course access, fees, content, certificates and privacy at an external destination follow that provider’s terms. Stride does not automatically confirm your course completion with those providers.</p>
    <h2 id="availability">Availability, changes and costs</h2>
    <p>The current release is free to use. Independent course providers may charge their own fees. If Stride introduces a paid feature, its price and conditions will be shown before you choose to purchase it.</p>
    <p>Features may change or be interrupted for maintenance, technical failures or safety reasons. In-app updates appear when you open or return to Stride; email and push study reminders are not currently available. Keep your own copy of important learning records and resources.</p>
    <p>We do not guarantee uninterrupted availability or a particular learning outcome. Nothing in these terms excludes a guarantee or responsibility that applicable law does not allow us to exclude.</p>
    <h2 id="closure">Stopping use and closing your account</h2>
    <p>You can stop using Stride at any time. Logging out does not delete your account or cloud records. To request account closure or deletion, contact support from your account email. Requests are handled manually after ownership is verified; there is no self-service account deletion button.</p>
    <p>Account deletion can affect authored content and groups you own. We explain the consequences and confirm the scope before making an irreversible change. Retention limits and privacy requests are described in the <Link href="/privacy#retention">Privacy Policy</Link>.</p>
    <h2 id="rights">Your legal rights</h2>
    <p>These terms do not take away mandatory consumer, privacy or other rights available to you under applicable law. If part of these terms cannot lawfully be enforced, the remaining provisions continue to apply to the extent permitted. Contact support first if you have a concern so we can try to resolve it.</p>
    <h2 id="updates">Changes to these terms</h2>
    <p>We update the version and effective date when these terms change. Material changes will be identified on the service before they take effect, with any further notice or agreement required by applicable law. Changes do not remove rights you already have under mandatory law.</p>
  </article>;
}

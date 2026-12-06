import { ContactLine, LegalLayout, LegalSection } from './LegalLayout';

export function PrivacyPolicyPage() {
  return (
    <LegalLayout
      title="Privacy Policy"
      intro="GYAN-26 is a quiz platform used by students from Junior KG to PhD, so many of our players are children. We collect as little as we can, show as little as we can, and let you delete everything."
    >
      <LegalSection heading="What we collect">
        <ul className="list-disc space-y-1 pl-5">
          <li>Account details: your name, email, phone number (if you give one), date of birth, education level, school or college, city and state.</li>
          <li>For players under 18: a parent or guardian’s name, contact details and the time they gave consent.</li>
          <li>Your activity: quiz and competition answers, scores, ranks, certificates, practice streaks and badges.</li>
          <li>Technical data: your IP address and device details in server logs and security checks (for example, to stop repeated failed sign-ins).</li>
          <li>An optional profile photo.</li>
        </ul>
      </LegalSection>

      <LegalSection heading="How we use it">
        <p>
          To run quizzes and competitions, rank players, issue certificates, show your progress, keep accounts secure and send emails you need
          (verification, password reset, notices from teachers). We do not sell your data and we do not show advertising.
        </p>
      </LegalSection>

      <LegalSection heading="What other people can see">
        <ul className="list-disc space-y-1 pl-5">
          <li>Public leaderboards show only your first name and the first letter of your last name, for example “Aarav S.”</li>
          <li>You can hide yourself completely. In Profile, switch on “Hide me from public leaderboards” and you appear as “Anonymous player” with no photo.</li>
          <li>Your teachers can see your name and results for classes and quizzes you join. Administrators can see account details so they can run the platform.</li>
          <li>A certificate has a public verification page that confirms it is genuine and shows the name on it.</li>
        </ul>
      </LegalSection>

      <LegalSection heading="Children">
        <p>
          Players under 18 need a parent or guardian’s details when they register. A parent or guardian can ask us to delete a child’s account at
          any time (see “Your choices”).
        </p>
      </LegalSection>

      <LegalSection heading="Who we share data with">
        <p>
          We use service providers to run GYAN-26: hosting and a database, an email service for messages, and image storage for profile photos.
          They process data only on our behalf. We may also share data if the law requires it.
        </p>
      </LegalSection>

      <LegalSection heading="Your choices">
        <ul className="list-disc space-y-1 pl-5">
          <li>Edit your details any time in Profile.</li>
          <li>
            Delete your account and data in Profile under “Privacy and data”. Your name, email, phone, photo, school, city and sign-in details are
            erased and your notifications and class memberships are removed.
          </li>
          <li>
            To keep other players’ scores and ranks correct, your past results are kept but show “Deleted user” and can no longer be linked to you.
            Certificates stay verifiable under the same anonymous name.
          </li>
          <li>Players cannot delete admin accounts themselves; a super admin does that.</li>
        </ul>
      </LegalSection>

      <LegalSection heading="Keeping data safe">
        <p>
          Passwords are stored as one-way hashes, connections are encrypted, sign-ins are rate limited and accounts lock for a short time after
          repeated wrong passwords. No system is perfectly secure, so please choose a strong password and do not share it.
        </p>
      </LegalSection>

      <LegalSection heading="Questions or requests">
        <ContactLine />
      </LegalSection>
    </LegalLayout>
  );
}

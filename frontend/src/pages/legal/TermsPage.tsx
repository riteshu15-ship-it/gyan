import { ContactLine, LegalLayout, LegalSection } from './LegalLayout';

export function TermsPage() {
  return (
    <LegalLayout
      title="Terms of Use"
      intro="These are the ground rules for using GYAN-26. By creating an account you agree to them. If you are under 18, please read them with a parent or guardian."
    >
      <LegalSection heading="Your account">
        <ul className="list-disc space-y-1 pl-5">
          <li>Give true information and keep your password private. You are responsible for what happens on your account.</li>
          <li>One person, one account. Sharing accounts or using someone else’s is not allowed.</li>
        </ul>
      </LegalSection>

      <LegalSection heading="Playing fair">
        <ul className="list-disc space-y-1 pl-5">
          <li>Answer by yourself. Do not use other people, tools or answer keys during competitions or exam-mode quizzes.</li>
          <li>Do not try to break, overload or get around the platform, including the timer, scoring and security.</li>
          <li>In exam mode, leaving the quiz screen is counted. Too many times and the attempt is submitted automatically and may not earn a certificate.</li>
          <li>Be kind. Team and display names must not be offensive or reveal private information.</li>
        </ul>
      </LegalSection>

      <LegalSection heading="Scores, ranks and certificates">
        <p>
          Scores, timing and ranks are calculated by our servers and are final unless a mistake is found, in which case results may be corrected.
          Certificates can be withdrawn if they were earned unfairly.
        </p>
      </LegalSection>

      <LegalSection heading="Content">
        <p>
          Questions and quizzes are created by teachers and administrators. We try to keep them accurate, and you can report a question you think
          is wrong. You keep ownership of anything you create, and allow GYAN-26 to show it to the people you share it with.
        </p>
      </LegalSection>

      <LegalSection heading="Availability">
        <p>
          We work to keep GYAN-26 running but cannot promise it will always be available. Features may change. We may suspend accounts that break
          these terms.
        </p>
      </LegalSection>

      <LegalSection heading="Privacy">
        <p>How we handle your data is explained in our Privacy Policy, including how to hide yourself from leaderboards and delete your account.</p>
      </LegalSection>

      <LegalSection heading="Contact">
        <ContactLine />
      </LegalSection>
    </LegalLayout>
  );
}

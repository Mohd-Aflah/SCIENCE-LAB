import React from 'react'
import { Link, useParams } from 'react-router-dom'

const legalContent = {
  privacy: {
    title: 'Privacy Policy',
    intro: 'Science Lab is designed as a learning and simulation website. We keep the experience lightweight and avoid collecting personal learning data inside this app.',
    sections: [
      ['Information We Use', 'Science Lab may use browser storage for preferences such as theme mode. If you contact us by email, your message and email address are used only to respond to your request.'],
      ['Analytics and Hosting', 'If analytics or hosting logs are enabled by the deployment platform, they should be used for security, reliability, and aggregate product improvement. Do not enter private personal data into simulations or calculators.'],
      ['Children and Students', 'The site is built for science learning. Schools and guardians should supervise student use according to their local policies.'],
      ['Contact', 'Questions about privacy can be sent to support@aflah.xyz.'],
    ],
  },
  terms: {
    title: 'Terms of Use',
    intro: 'Science Lab provides educational references, calculators, and interactive simulations. It is not a substitute for certified engineering, medical, chemical safety, or legal advice.',
    sections: [
      ['Educational Use', 'You may use the site for study, teaching, experimentation, and demonstration. Simulation values are simplified models and should be checked before professional use.'],
      ['Acceptable Use', 'Do not use the site to plan unsafe experiments, bypass safety requirements, or misrepresent simulation outputs as certified measurements.'],
      ['Availability', 'Science Lab may update, remove, or improve features as the platform evolves.'],
      ['Contact', 'Support and business inquiries can be sent to support@aflah.xyz.'],
    ],
  },
  copyright: {
    title: 'Copyright Notice',
    intro: 'Science Lab is developed by Mohd-Aflah. The platform design and application experience are protected by applicable copyright laws.',
    sections: [
      ['Ownership', 'Copyright © 2026 Mohd-Aflah. Licensed under the MIT License unless stated otherwise.'],
      ['Attribution', 'When referencing this project, cite Science Lab and link to aflah.xyz.'],
      ['Permissions', 'For reuse, partnership, or institutional licensing questions, contact support@aflah.xyz.'],
    ],
  },
}

const Legal = () => {
  const { page = 'privacy' } = useParams()
  const content = legalContent[page] || legalContent.privacy

  return (
    <main className="legal-page">
      <nav className="legal-nav" aria-label="Legal pages">
        <Link to="/" className="btn">Home</Link>
        <Link to="/legal/privacy" className="legal-nav-link">Privacy</Link>
        <Link to="/legal/terms" className="legal-nav-link">Terms</Link>
        <Link to="/legal/copyright" className="legal-nav-link">Copyright</Link>
      </nav>

      <section className="legal-document">
        <p className="eyebrow">Science Lab</p>
        <h1>{content.title}</h1>
        <p className="legal-intro">{content.intro}</p>
        {content.sections.map(([heading, body]) => (
          <article key={heading}>
            <h2>{heading}</h2>
            <p>{body}</p>
          </article>
        ))}
        <div className="legal-footer">
          Developed by <a href="https://aflah.xyz">Mohd-Aflah</a>. Support: <a href="mailto:support@aflah.xyz">support@aflah.xyz</a>.
        </div>
      </section>
    </main>
  )
}

export default Legal

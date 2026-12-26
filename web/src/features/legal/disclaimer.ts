/**
 * The Legal Disclaimer of M/s Shree Balaji Granites — the owner's own document ("LEGAL DISCLAIMER.docx"), word for word,
 * line by line, nothing rewritten, reframed or added (owner message of 2026-10-17, D-372). It is shown on `/legal-disclaimer`
 * and in the box every first-time visitor accepts. `kind` only says how a line is set (the title, the firm's name, the
 * effective date, a numbered heading, a paragraph, a line of the contact block); the `text` is the document's.
 *
 * Do not edit a word here without the owner's new document. When the wording changes, also change
 * `LEGAL_DISCLAIMER_VERSION` in `packages/shared/src/constants/legal.ts`, so every visitor accepts the new version.
 */
export type DisclaimerKind = 'title' | 'firm' | 'effective' | 'heading' | 'text' | 'contact';

export interface DisclaimerLine {
  kind: DisclaimerKind;
  text: string;
}

export const DISCLAIMER: readonly DisclaimerLine[] = [
  { kind: 'title', text: 'LEGAL DISCLAIMER' },
  { kind: 'firm', text: 'M/s Shree Balaji Granites' },
  { kind: 'effective', text: 'Effective Date: 18-10-2016' },
  { kind: 'heading', text: '1. General Information' },
  {
    kind: 'text',
    text: 'The information provided on the M/s Shree Balaji Granites website (“Website”) is for general informational and business purposes only. M/s Shree Balaji Granites makes reasonable efforts to ensure that the information published on this Website is accurate and up to date. However, we do not warrant or guarantee the completeness, accuracy, reliability, suitability, or availability of any information, product description, image, specification, or service displayed on this Website.',
  },
  { kind: 'heading', text: '2. Product Description, Colour and Natural Variations' },
  {
    kind: 'text',
    text: 'Natural stone, granite, marble, sandstone, and other stone products may vary in colour, texture, pattern, grain, dimensions, finish, and appearance due to their natural characteristics, quarry origin, processing methods, and lighting conditions.',
  },
  {
    kind: 'text',
    text: 'Images, photographs, samples, illustrations, and digital representations displayed on this Website are indicative only and may not exactly represent the final supplied material. Customers are advised to verify the actual product, specifications, finish, dimensions, and quantity before placing an order.',
  },
  { kind: 'heading', text: '3. Prices, Quotations and Availability' },
  {
    kind: 'text',
    text: 'All prices, quotations, product details, stock information, delivery schedules, and commercial terms displayed on this Website are subject to confirmation by M/s Shree Balaji Granites. Unless expressly stated otherwise in a written quotation or agreement, website information does not constitute a binding offer or guarantee of supply.',
  },
  {
    kind: 'text',
    text: 'Prices may change without prior notice, subject to applicable law and any confirmed contractual commitments.',
  },
  { kind: 'heading', text: '4. No Professional or Technical Advice' },
  {
    kind: 'text',
    text: 'Information regarding stone selection, installation, structural suitability, load-bearing capacity, durability, maintenance, and application is provided for general guidance only. Customers, architects, engineers, contractors, and other professionals should independently verify technical requirements and obtain appropriate professional advice before using any product for a particular purpose.',
  },
  { kind: 'heading', text: '5. Limitation of Liability' },
  {
    kind: 'text',
    text: 'To the maximum extent permitted under applicable Indian law, M/s Shree Balaji Granites shall not be liable for any indirect, incidental, special, or consequential loss arising from the use of, or inability to use, this Website or reliance on information published on it.',
  },
  {
    kind: 'text',
    text: 'Nothing in this Disclaimer excludes or limits liability where such exclusion or limitation is prohibited by applicable law, or any liability that cannot lawfully be excluded.',
  },
  { kind: 'heading', text: '6. Third-Party Websites and Links' },
  {
    kind: 'text',
    text: 'This Website may contain links to third-party websites, platforms, or services for convenience and information. M/s Shree Balaji Granites does not control or endorse all third-party content and shall not be responsible for the accuracy, availability, security, privacy practices, or policies of such external websites.',
  },
  {
    kind: 'text',
    text: 'Users are advised to review the applicable terms and privacy policies of third-party websites before using them.',
  },
  { kind: 'heading', text: '7. Intellectual Property Rights' },
  {
    kind: 'text',
    text: 'Unless otherwise stated, the text, photographs, logos, graphics, designs, product descriptions, branding, and other content appearing on this Website are owned by or lawfully used by M/s Shree Balaji Granites.',
  },
  {
    kind: 'text',
    text: 'No content may be copied, reproduced, modified, published, distributed, or commercially exploited without prior written permission from the relevant rights holder, except as permitted by applicable law.',
  },
  { kind: 'heading', text: '8. Mining, Quarrying and Regulatory Compliance' },
  {
    kind: 'text',
    text: 'Where M/s Shree Balaji Granites engages in or represents activities involving mining, quarrying, processing, transportation, trading, or supply of stone materials, such activities shall be subject to the applicable licences, permissions, environmental requirements, mineral concession rules, transit documentation, and other statutory requirements.',
  },
  {
    kind: 'text',
    text: 'Nothing on this Website shall be interpreted as a representation that any particular mining lease, quarry, mineral right, environmental approval, or government permission exists unless expressly confirmed by valid documentation.',
  },
  { kind: 'heading', text: '9. Orders, Payments and Written Agreements' },
  {
    kind: 'text',
    text: 'Any purchase, sale, supply, transportation, or other commercial transaction shall be governed by the applicable quotation, purchase order, invoice, written agreement, and relevant statutory provisions. In the event of a conflict between general website information and a duly executed written agreement, the terms of that agreement shall prevail to the extent legally permissible.',
  },
  { kind: 'heading', text: '10. Website Availability and Security' },
  {
    kind: 'text',
    text: 'M/s Shree Balaji Granites does not guarantee uninterrupted or error-free access to this Website. Temporary suspension, technical issues, maintenance, or circumstances beyond reasonable control may affect website availability.',
  },
  {
    kind: 'text',
    text: 'Users are responsible for ensuring that their devices and systems are appropriately protected when accessing online services.',
  },
  { kind: 'heading', text: '11. Governing Law and Jurisdiction' },
  {
    kind: 'text',
    text: 'This Disclaimer shall be governed by the laws of India. Subject to applicable law and the jurisdiction of any competent statutory or judicial authority, disputes arising from the use of this Website shall be subject to the jurisdiction of the competent courts at [Insert City and State].',
  },
  { kind: 'heading', text: '12. Amendments' },
  {
    kind: 'text',
    text: 'M/s Shree Balaji Granites reserves the right to amend, update, or modify this Disclaimer from time to time. The revised version shall become applicable upon publication on this Website, subject to applicable law and existing contractual obligations.',
  },
  { kind: 'heading', text: '13. Contact Information' },
  {
    kind: 'text',
    text: 'For questions, clarifications, or concerns regarding this Disclaimer, please contact:',
  },
  { kind: 'contact', text: 'Business Name: M/s Shree Balaji Granites' },
  { kind: 'contact', text: 'Registered Office:' },
  { kind: 'contact', text: 'E-37, RIICO Industrial Area,' },
  { kind: 'contact', text: 'Baggad, Baggad-Bhim,' },
  { kind: 'contact', text: 'Rajsamand 313341,' },
  { kind: 'contact', text: 'Rajasthan, India' },
  { kind: 'contact', text: 'Email: sbgindiarj@gmail.com' },
  { kind: 'contact', text: 'Telephone: +91-9024780751' },
  { kind: 'contact', text: 'Website: https://sbgindia.com/' },
];

// ---------------------------------------------------------------------
//  SITE CONFIG — edit this file to change names, links and projects.
//  Everything on the landing page (contact + work links) is read from here.
// ---------------------------------------------------------------------
window.SITE = {
  // Optional: text shown in the middle of the snow ring. Leave "" for none.
  name: "",

  // Contact links. `text` is shown under the label (useful because some
  // browsers/viewers block mailto: links, so the address stays readable).
  contact: [
    { label: "Email",    text: "joel.vasama.24[at]ucl.ac.uk",          href: "mailto:joel.vasama.24[at]ucl.ac.uk" },
    { label: "LinkedIn", text: "linkedin.com/in/joel-vasama", href: "https://www.linkedin.com/in/joel-vasama-3339a7178" },
    { label: "Bluesky",  text: "@jokuel.bsky.social",    href: "https://bsky.app/profile/jokuel.bsky.social" }
  ],

  // Work links. Each points to a project page folder.
  work: [
    { label: "Abnormal Social Inference in Psychosis",  href: "projects/psychosis/index.html" },
    { label: "Adaptive Use of Social Learning Mechanisms", href: "projects/social-learning/index.html" },
    { label: "Analytic vs Holistic Learning",           href: "projects/analytic-holistic/index.html" },
    { label: "Vicarious Experience in Metacognition",   href: "projects/vicarious-experience/index.html" },
    { label: "Secret Santa Randomiser",                 href: "projects/secret-santa/index.html" }
  ]
};

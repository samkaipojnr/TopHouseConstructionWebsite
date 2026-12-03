/*
 * Top House Construction: site configuration.
 * This is the ONE place to connect the quote form. See README.md ("Connect the quote form").
 *
 * provider:        "formspree" or "web3forms"
 * formspreeEndpoint: the form URL from your Formspree dashboard, e.g. "https://formspree.io/f/abcdwxyz"
 * web3formsAccessKey: the access key Web3Forms emails you
 * enableFileUpload: set true ONLY if your plan supports uploads.
 *                   Formspree: file uploads need a paid plan.
 *                   Web3Forms: file uploads need the Pro plan.
 *                   When false, the photo field is hidden and the form still works.
 *
 * While an endpoint/key still contains a [placeholder], the form does NOT send anything.
 * It shows a "not connected yet" message instead, so no real submission is ever made by accident.
 */
window.THC_CONFIG = {
  provider: "formspree",
  formspreeEndpoint: "https://formspree.io/f/[YOUR_FORMSPREE_FORM_ID]",
  web3formsEndpoint: "https://api.web3forms.com/submit",
  web3formsAccessKey: "[YOUR_WEB3FORMS_ACCESS_KEY]",
  enableFileUpload: false,
  maxFileSizeMB: 5,
  phoneForErrors: "021 479 936"
};

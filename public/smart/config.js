// NEST · SMART on FHIR settings. Client IDs are public identifiers, not secrets.
// Epic: register NEST at fhir.epic.com (Build Apps), then paste the Non-Production Client ID below,
// or add ?client_id=… to the launch URL while testing.
window.NEST_SMART = {
  // Read-only: NEST only ever reads Patient and Observation. SMART v1 scope names, which Epic and the SMART
  // Health IT launcher both accept. The SMART v2 equivalents are patient/Patient.r and patient/Observation.rs.
  scope: 'launch openid fhirUser patient/Patient.read patient/Observation.read',
  standaloneScope: 'launch/patient openid fhirUser patient/Patient.read patient/Observation.read',
  clients: [
    { match: /fhir\.epic\.com/i, label: 'Epic sandbox', clientId: '' /* Epic Non-Production Client ID */ },
    { match: /smarthealthit\.org/i, label: 'SMART Health IT sandbox', clientId: 'nest-demo' },
    { match: /\/fhir\/r4$/i, label: 'Synthetic newborn test patients', clientId: 'nest-demo' }
  ],
  defaultClient: { label: 'EHR', clientId: '' },
  epicSandboxIss: 'https://fhir.epic.com/interconnect-fhir-oauth/api/FHIR/R4',
  smartSandboxIss: 'https://launch.smarthealthit.org/v/r4/fhir'
};

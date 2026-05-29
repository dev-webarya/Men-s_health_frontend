  const displayName = intakeData.useAlias
    ? intakeData.aliasName || intakeData.fullName
    : intakeData.fullName || intakeData.aliasName || patientSummary?.name;

  const doctorName = doctor?.name || doctor?.fullName || 'Doctor';

  const keyItems = [

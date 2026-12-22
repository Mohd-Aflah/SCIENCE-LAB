import React from 'react'
import ScienceLab from '../components/science/ScienceLab'
import { chemistryCategories, chemistryConstants } from '../data/chemistryData'

const ChemistryLab = () => {
  return (
    <ScienceLab
      title="Chemistry Lab"
      categories={chemistryCategories}
      allConstants={chemistryConstants}
      accentColor="#00ff88"
      homeLabel="Chemistry Home"
      homeIcon="⚗️"
      pageColor="#00ff88"
      molarMassTool
    />
  )
}

export default ChemistryLab

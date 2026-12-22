import React from 'react'
import ScienceLab from '../components/science/ScienceLab'
import { physicsCategories, physicsConstants } from '../data/physicsData'
import { extendedPhysicsConcepts } from '../data/physicsDataExtended'

// Built once at module load so ScienceLab's memoised search isn't invalidated every render
const allCategories = [...physicsCategories, ...extendedPhysicsConcepts]

const PhysicsPlayground = () => {
  return (
    <ScienceLab
      title="Physics Playground"
      categories={allCategories}
      allConstants={physicsConstants}
      accentColor="#00d4ff"
      homeLabel="Physics Home"
      homeIcon="⚛️"
      pageColor="#00d4ff"
    />
  )
}

export default PhysicsPlayground

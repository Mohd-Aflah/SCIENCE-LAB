import React from 'react'
import ScienceLab from '../components/science/ScienceLab'
import { physicsCategories, physicsConstants } from '../data/physicsData'
import { extendedPhysicsConcepts } from '../data/physicsDataExtended'
const PhysicsPlayground = () => {
  return (
    <ScienceLab
      title="Physics Playground"
      categories={[...physicsCategories, ...extendedPhysicsConcepts]}
      allConstants={physicsConstants}
      accentColor="#00d4ff"
      homeLabel="Physics Home"
      homeIcon="⚛️"
      pageColor="#00d4ff"
    />
  )
}

export default PhysicsPlayground

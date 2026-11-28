import { Link } from '@tanstack/react-router'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs'
import design from '../assets/services/design.jpg'
import production from '../assets/services/production.jpg'
import campaign from '../assets/services/campaign.jpg'
import technology from '../assets/services/technology.jpg'

const images = [design, production, campaign, technology]

export function ServiceTabs({ services }: { services: string[][] }) {
  return (
    <Tabs defaultValue={services[0][0]}>
      <TabsList className="service-tabs" aria-label="Agency services">
        {services.map(([name]) => (
          <TabsTrigger key={name} value={name}>
            {name}
          </TabsTrigger>
        ))}
      </TabsList>
      {services.map(([name, description], index) => (
        <TabsContent key={name} value={name} className="service-panel">
          <img
            alt=""
            loading="lazy"
            src={images[index]}
            width={920}
            height={640}
          />
          <div>
            <h3>{name}</h3>
            <p>{description}</p>
            <Link to="/contact">Discuss your project ↗</Link>
          </div>
        </TabsContent>
      ))}
    </Tabs>
  )
}

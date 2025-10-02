'use client';

import * as React from "react";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  StatTile,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  TokenChip,
  useToast,
} from "@ra1o/ui";

export interface HomeShowcaseTab {
  key: string;
  label: string;
  summary: string;
  bullets: Array<{ title: string; description: string }>;
}

export interface HomeShowcaseCard {
  title: string;
  description: string;
}

export interface HomeShowcaseProps {
  tabs: HomeShowcaseTab[];
  cards: HomeShowcaseCard[];
}

export const HomeShowcase = ({ tabs, cards }: HomeShowcaseProps) => {
  const { publish } = useToast();
  const [activeTab, setActiveTab] = React.useState(tabs[0]?.key ?? "");

  return (
    <section className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="glass-panel rounded-3xl p-6">
        <TabsList>
          {tabs.map((tab) => (
            <TabsTrigger key={tab.key} value={tab.key}>
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
        {tabs.map((tab) => (
          <TabsContent key={tab.key} value={tab.key} className="mt-6 space-y-6">
            <p className="text-base text-muted-foreground">{tab.summary}</p>
            <div className="grid gap-4 md:grid-cols-2">
              {tab.bullets.map((bullet) => (
                <Card key={bullet.title} className="border-none bg-surface/50">
                  <CardHeader>
                    <CardTitle className="text-base">{bullet.title}</CardTitle>
                    <CardDescription>{bullet.description}</CardDescription>
                  </CardHeader>
                </Card>
              ))}
            </div>
            <Button
              variant="primary"
              onClick={() =>
                publish({
                  title: "M1 foundation ready",
                  description: "Design system, types, SDK utilities and app shell are now available.",
                  variant: "success",
                })
              }
            >
              Trigger toast
            </Button>
          </TabsContent>
        ))}
      </Tabs>
      <div className="flex flex-col gap-6">
        <div className="grid gap-4">
          {cards.map((card) => (
            <Card key={card.title} className="border-none bg-surface/60">
              <CardHeader>
                <CardTitle className="text-lg">{card.title}</CardTitle>
                <CardDescription>{card.description}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
        <StatTile
          label="Total components"
          value="8 primitives"
          change={{ value: "+8", direction: "up" }}
          helper="M1 scope"
        />
        <TokenChip symbol="REEF" name="Reef Native" balance="1,245.98" status="active" />
      </div>
    </section>
  );
};

export interface RelatedGuide { to: string; anchor: string }

const calculator: RelatedGuide = { to: "/child-maintenance-calculator", anchor: "Work out your amount with our free child maintenance calculator" };
const guide: RelatedGuide = { to: "/resources/child-maintenance-guide", anchor: "Complete guide to child maintenance in the UK" };
const covers: RelatedGuide = { to: "/resources/what-does-child-maintenance-cover", anchor: "What does child maintenance cover?" };
const howLong: RelatedGuide = { to: "/resources/how-long-do-you-pay-child-maintenance", anchor: "How long do you pay child maintenance?" };
const fair: RelatedGuide = { to: "/resources/is-my-child-maintenance-fair", anchor: "Is my child maintenance fair?" };
const agreement: RelatedGuide = { to: "/resources/child-maintenance-agreement", anchor: "How to write a child maintenance agreement" };
const finances: RelatedGuide = { to: "/resources/finances-after-separation", anchor: "Finances after separation and your child maintenance options" };
const talking: RelatedGuide = { to: "/resources/talking-to-your-ex-about-money", anchor: "How to talk to your ex about money without a row" };
const conflict: RelatedGuide = { to: "/resources/parental-conflict-and-children", anchor: "How parental conflict affects children" };
const tips: RelatedGuide = { to: "/resources/financial-coparenting-tips", anchor: "Financial co-parenting tips for separated parents" };

/** Website-only "Related guides" block under each resource article. Every page links to the calculator and to the guides on the same topic. */
export const relatedGuides: Record<string, readonly RelatedGuide[]> = {
  "/resources/what-does-child-maintenance-cover": [calculator, guide, fair, howLong, agreement],
  "/resources/how-long-do-you-pay-child-maintenance": [calculator, guide, covers, fair, finances],
  "/resources/is-my-child-maintenance-fair": [calculator, guide, covers, howLong, agreement],
  "/resources/finances-after-separation": [calculator, covers, fair, agreement, tips],
  "/resources/child-maintenance-agreement": [calculator, guide, fair, covers, talking],
  "/resources/parental-conflict-and-children": [calculator, talking, finances, tips],
  "/resources/talking-to-your-ex-about-money": [calculator, conflict, agreement, finances, tips],
};

"use strict";
const cases = [
  {name:"Chapter 11 · Negative messages", title:"The missing speaking slot", role:"a longtime sponsor",
   brief:"You promised a sponsor a talk at tomorrow’s fair. A scheduling error removed the slot. The printer needs corrections in 20 minutes. Contact the sponsor.",
   known:"Your sponsor has prepared a talk and expects to speak tomorrow.",
   samples:[
     ["We’re adjusting tomorrow’s program and wanted to keep you informed.","Should I still bring my slides tomorrow?","I appreciate the update. Does the change affect the talk we prepared together?"],
     ["Our scheduling error means we cannot give you the speaking slot we promised tomorrow. Could I call you in the next ten minutes?","Yes, please call. I’ll pause preparations and tell my team after we speak.","I’m disappointed after preparing the talk. I appreciate you owning the error and would like to discuss how we move forward."]]},
  {name:"Chapter 10 · Routine messages",title:"The volunteer room change",role:"a volunteer coordinator",
   brief:"Check-in has moved from Hall A to Room 204. Volunteers arrive at 8 a.m. Ask the coordinator to direct them and move the signs.",
   known:"Volunteers were told to meet in Hall A and have already printed signs.",
   samples:[
     ["Check-in has moved upstairs. Thanks for helping tomorrow.","Which room should I send volunteers to, and when?","I can help. What should I tell the volunteers who already put up signs?"],
     ["Please meet in Room 204 at 8 a.m. and move the Hall A check-in signs to direct arrivals upstairs.","I’ll send the team to Room 204 at 8 and assign someone to move the signs.","I’ll thank the volunteers for adjusting and tell them where to meet."]]},
  {name:"Chapter 12 · Persuasive messages",title:"The backup room request",role:"the dean responsible for event funds",
   brief:"Ask the dean to approve a $200 backup room. Last year 30 students missed an employer talk when the main room filled. You can release the reservation by Friday at no charge.",
   known:"The dean wants students to have access and must justify expenses.",
   samples:[
     ["Could you approve a backup room so the fair goes smoothly?","How much would it cost, and when must I decide?","How would I explain the value of this request to other departments?"],
     ["Last year 30 students missed a full talk. May we reserve a $200 backup room and release it free by Friday if registrations are low?","Please send registration numbers on Thursday so I can review the reservation before Friday.","I can explain the access benefit to colleagues. How will other departments know when a similar request qualifies?"]]}
];
const el = id => document.getElementById(id);
const scenario = el("scenario"), draft = el("draft"), priority = el("priority");
const records = cases.map(() => []);
const drafts = cases.map(c => ({message:c.samples[0][0], prediction:"", priority:0}));
let active = 0, pending = null;
cases.forEach((c,i) => scenario.add(new Option(c.name,i)));
function displayCase() {
  const c = cases[active], saved = drafts[active];
  el("title").textContent = c.title;
  el("brief").textContent = c.brief;
  el("known").textContent = c.known;
  draft.value = saved.message;
  priority.selectedIndex = saved.priority;
  el("prediction").value = saved.prediction;
  cancelPeer();
  render();
}
function cancelPeer() {
  pending = null;
  el("peer").hidden = true;
  el("answer").value = "";
  el("status").textContent = "";
}
scenario.onchange = () => {
  drafts[active] = {message:draft.value, prediction:el("prediction").value, priority:priority.selectedIndex};
  active = scenario.selectedIndex;
  displayCase();
};
el("example").onclick = () => {
  const samples = cases[active].samples;
  draft.value = samples[draft.value === samples[0][0] ? 1 : 0][0];
  cancelPeer();
};
[draft,priority,el("prediction")].forEach(field => field.addEventListener("input",cancelPeer));
function render() {
  const history = el("history");
  history.replaceChildren();
  records[active].slice().reverse().forEach((r,i) => {
    const card = document.createElement("article");
    const title = document.createElement("h3");
    title.textContent = "Trial " + (records[active].length-i);
    card.append(title);
    for (const [label,value] of [["Message",r.message],["Prediction",r.prediction],["Reader priority",r.priority],[r.source,r.reply]]) {
      const heading = document.createElement("strong"), paragraph = document.createElement("p");
      heading.textContent = label;
      paragraph.textContent = value;
      card.append(heading,paragraph);
    }
    history.append(card);
  });
  el("results").hidden = !records[active].length;
}
function save(trial,reply,source) {
  records[active].push({...trial,reply,source});
  cancelPeer();
  render();
  el("status").textContent = "Reply added. Change one sentence or reader priority and replay.";
  el("results").scrollIntoView({block:"start"});
}
el("send").onclick = async () => {
  const c = cases[active];
  const trial = {message:draft.value.trim(), prediction:el("prediction").value.trim(), priority:priority.value};
  if (!trial.message || !trial.prediction) {
    el("status").textContent = "Enter a message and a prediction before revealing the reply.";
    (trial.message ? el("prediction") : draft).focus();
    return;
  }
  cancelPeer();
  const controls = [scenario,draft,priority,el("prediction"),el("example"),el("send")];
  controls.forEach(x => x.disabled = true);
  let session;
  try {
    const options = {expectedInputs:[{type:"text",languages:["en"]}],expectedOutputs:[{type:"text",languages:["en"]}]};
    if (globalThis.LanguageModel && await LanguageModel.availability(options) === "available") {
      el("status").textContent = "The simulated reader is considering your message…";
      session = await LanguageModel.create({...options,initialPrompts:[{role:"system",content:
        "In this fictional classroom exercise you are "+c.role+". Your prior knowledge: "+c.known+" Your priority: "+trial.priority+". Reply in character in one or two sentences to the incoming message. Use only what you know. Ask for clarification when necessary. Do not coach or grade."}]});
      const reply = (await session.prompt(trial.message)).trim();
      if (reply) {save(trial,reply,"Browser AI reply");return;}
    }
  } catch { /* The classroom modes below also work offline. */ }
  finally {
    session?.destroy();
    controls.forEach(x => x.disabled = false);
  }
  const match = c.samples.find(s => s[0] === trial.message);
  if (match) save(trial,match[priority.selectedIndex+1],"Authored example reply");
  else {
    pending = trial;
    el("peer").hidden = false;
    el("answer").focus();
  }
};
el("record").onclick = () => {
  if (pending && el("answer").value.trim()) save(pending,el("answer").value.trim(),"Classmate’s reply");
};
displayCase();

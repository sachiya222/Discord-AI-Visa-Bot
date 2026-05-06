const {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  ButtonBuilder,
  ButtonStyle,
  ActionRowBuilder,
  ChannelType,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  REST,
  Routes,
  SlashCommandBuilder,
} = require('discord.js');
require('dotenv').config();

// ─────────────────────────────────────────────
//  CONFIG
// ─────────────────────────────────────────────
const VISA_APPROVED_IMAGE =
  'https://media.discordapp.net/attachments/1494634956239147152/1501266398222225540/Visa_Approved.png?ex=69fb72c9&is=69fa2149&hm=0987fb7d892f74148676befd39db6b0aafb95be8adfeb591f1edc2b9fee980ca&=&format=webp&quality=lossless';
const VISA_REJECTED_IMAGE =
  'https://media.discordapp.net/attachments/1494634956239147152/1501266420615610439/Visa_reject.png?ex=69fb72ce&is=69fa214e&hm=d03335260227cb04a64a913f06cd74f86bb2fa813c5d7bef9dc26e8be1269712&=&format=webp&quality=lossless';

const CHANNEL_APPLICATIONS = 'ᴠɪsᴀ-ᴀᴘᴘʟɪᴄᴀᴛɪᴏɴs';
const CHANNEL_STATUS       = 'ʀɪᴄᴏ-ᴠɪsᴀ-sᴛᴀᴛᴜs';
const CHANNEL_PENDING      = 'ᴘᴇɴᴅɪɴɢ-ɪɴᴛᴇʀᴠɪᴇᴡ';
const CHANNEL_COMMANDS     = 'ᴠɪsᴀ-ᴄᴏᴍᴍᴀɴᴅ';

const ROLE_PENDING  = 'Pending Interview';
const ROLE_VISA     = 'PR LK VISA';
const ROLE_REJECTED = 'Visa Rejected';

const COOLDOWN_MS        = 7 * 24 * 60 * 60 * 1000;  // 7 days
const MIN_ACCOUNT_AGE_MS = 90 * 24 * 60 * 60 * 1000; // ~3 months

// ─────────────────────────────────────────────
//  AI DETECTION CONFIG
// ─────────────────────────────────────────────
const AI_SCORE_THRESHOLD = 75;  // 0–100; above this = likely AI
const AI_MAX_RETRIES     = 3;   // fail attempts before auto-flag

// ─────────────────────────────────────────────
//  QUESTIONS
// ─────────────────────────────────────────────
const questions = [
  { id: 'q1',  type: 'text',   label: 'What is your OC Full Name?' },
  { id: 'q2',  type: 'text',   label: 'What is your IC Name?' },
  { id: 'q3',  type: 'text',   label: 'Discord ID' },
  { id: 'q4',  type: 'text',   label: 'What is your Email?' },
  { id: 'q5',  type: 'text',   label: 'Mention your Social Links (FB/Insta)' },
  { id: 'q6',  type: 'text',   label: 'Steam Profile Link' },
  { id: 'q7',  type: 'text',   label: 'Steam Hex ID' },
  { id: 'q8',  type: 'text',   label: 'How did you get to know about us?' },
  { id: 'q9',  type: 'select', label: 'Are you a streamer?',                options: ['Yes', 'No'] },
  { id: 'q10', type: 'select', label: 'Do you have experience in RP?',      options: ['Beginner', 'Experienced', 'Veteran'] },
  { id: 'q11', type: 'text',   label: "Tell us about your character's background story.\nඔබ්ගේ චරිතයේ පසුබිම ගැන පහැදිලි කරන්න." },
  { id: 'q12', type: 'text',   label: 'What do you do if a random person points a gun at you?\nඅහඹු පුද්ගලයෙක් ඔබට තුවක්කුවක් එල්ල කළහොත් ඔබ කරන්නේ කුමක්ද?' },
  { id: 'q13', type: 'text',   label: 'You are injured after a car crash but there are no EMS online. What do you do in this situation?\nඔබ මෝටර් රථ අනතුරකින් තුවාල ලබා ඇත, නමුත් නගරයේ හදිසි සේවා නොමැත. මෙම තත්වය තුළ ඔබ කරන්නේ කුමක්ද?' },
  { id: 'q14', type: 'text',   label: 'You are caught doing something illegal by police, but you know there is no evidence on you. How do you handle the situation RP-wise?\nනීති විරෝධී දෙයක් කරමින් සිටියදී ඔබව පොලිසියට හසු වුණත්, ඔබ ගැන කිසිදු සාක්ෂියක් නොමැති බව ඔබ දන්නවා. RP අනුව ඔබ තත්වය හසුරුවන්නේ කෙසේද?' },
  { id: 'q15', type: 'text',   label: 'Have you ever been banned from a FiveM server before? If yes, explain what happened and what you learned.\nඔබ කවදා හෝ FiveM server යකින් Ban කර තිබේද? ඔව් නම්, සිදු වූ දේ සහ ඔබ ඉගෙන ගත් දේ පැහැදිලි කරන්න.' },
  { id: 'q16', type: 'select', label: 'If you are caught hacking, you will be permanently banned with no appeal. Do you understand?\nඔබ හැක් කර හසු වුවහොත්, ඔබව Permanent Ban කරනු ලැබේ. ඔබට තේරෙනවාද?', options: ['Yes', 'No'] },
];

// Questions that are purely factual/data-entry — skip AI check for these
const SKIP_AI_CHECK_IDS = new Set(['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7']);

const answerLabels = [
  'OC Full Name', 'IC Name', 'Discord ID', 'Email',
  'Social Links (FB/Insta)', 'Steam Profile Link', 'Steam Hex ID',
  'How did they hear about us', 'Streamer?', 'RP Experience',
  "Character's Background Story", 'Gun Pointed at You (RP)',
  'Car Crash / No EMS (RP)', 'Caught Illegal / No Evidence (RP)',
  'Previously Banned from FiveM?', 'Understands Hack = Perma Ban?',
];

const numberEmojis = [
  '1️⃣','2️⃣','3️⃣','4️⃣','5️⃣','6️⃣','7️⃣','8️⃣','9️⃣','🔟',
  '1️⃣1️⃣','1️⃣2️⃣','1️⃣3️⃣','1️⃣4️⃣','1️⃣5️⃣','1️⃣6️⃣',
];

// ─────────────────────────────────────────────
//  STATE
// ─────────────────────────────────────────────
const applicantData         = new Map(); // active in-progress applications
const completedApplications = new Map(); // submitted applications keyed by userId
const suspiciousList        = new Map(); // flagged players
const staffStats            = new Map(); // adminId → { username, approved, rejected }
const rejectionCooldowns    = new Map(); // userId → { rejectedAt: timestamp }
let   applicationCounter    = 0;

// ─────────────────────────────────────────────
//  AI DETECTION
// ─────────────────────────────────────────────

/**
 * Calls the Anthropic API to score how likely an answer is AI-generated.
 * Returns { score: 0–100, reason: string }
 */
async function checkAiScore(question, answer) {
  try {
    const prompt =
      `You are an AI-detection assistant. A user is filling out a roleplay server application.\n\n` +
      `Question: "${question}"\n` +
      `Answer: "${answer}"\n\n` +
      `Your job: determine how likely this answer was written by an AI (like ChatGPT, Gemini, etc.) rather than a real human typing naturally.\n\n` +
      `Scoring guide:\n` +
      `- 0–20: Clearly human — casual, typos, short, personal, colloquial\n` +
      `- 21–50: Probably human — decent grammar but no red flags\n` +
      `- 51–74: Suspicious — unusually structured, formal, or generic\n` +
      `- 75–100: Very likely AI — polished, structured, verbose, uses AI phrases like "furthermore", "in conclusion", "it is important to note", bullet points, perfect grammar throughout\n\n` +
      `Respond ONLY with valid JSON, no markdown, no explanation outside the JSON:\n` +
      `{"score": <0-100>, "reason": "<one short sentence explaining your score>"}`;

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 200,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    const data = await response.json();
    const text = data?.content?.[0]?.text ?? '';
    const parsed = JSON.parse(text.replace(/```json|```/g, '').trim());

    return {
      score:  Math.min(100, Math.max(0, Number(parsed.score) || 0)),
      reason: parsed.reason ?? 'No reason provided.',
    };
  } catch (err) {
    console.error('AI detection error:', err);
    // On failure, don't block the user — return a safe score
    return { score: 0, reason: 'Detection unavailable.' };
  }
}

// ─────────────────────────────────────────────
//  HELPERS
// ─────────────────────────────────────────────
function generateRef() {
  applicationCounter++;
  return `RICO-${String(applicationCounter).padStart(4, '0')}`;
}

function trackStaffAction(adminId, adminName, action /* 'approved' | 'rejected' */) {
  if (!staffStats.has(adminId)) {
    staffStats.set(adminId, { username: adminName, approved: 0, rejected: 0 });
  }
  const s = staffStats.get(adminId);
  s.username = adminName;
  s[action]++;
}

function hasStaffPermission(member) {
  return member.permissions.has('ManageRoles');
}

function buildAnswersBlock(answers, aiScores) {
  return answers
    .map((ans, i) => {
      const scoreInfo = aiScores?.[i] != null
        ? ` *(AI Score: **${aiScores[i]}**/100)*`
        : '';
      return `${numberEmojis[i] ?? `${i + 1}.`} **${answerLabels[i]}**${scoreInfo}\n${ans}`;
    })
    .join('\n\n');
}

function buildApplicationButtons(userId, isSuspicious) {
  return [new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`interview_btn_${userId}`).setLabel('📋 Send to Interview').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId(`sus_btn_${userId}`).setLabel(isSuspicious ? '✅ Unmark Suspicious' : '⚠️ Mark Suspicious').setStyle(isSuspicious ? ButtonStyle.Secondary : ButtonStyle.Danger),
    new ButtonBuilder().setCustomId(`deny_btn_${userId}`).setLabel('❌ Reject').setStyle(ButtonStyle.Danger),
  )];
}

function buildPostInterviewButtons(userId, isSuspicious) {
  return [new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`approve_btn_${userId}`).setLabel('✅ Approve Visa').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId(`sus_btn_${userId}`).setLabel(isSuspicious ? '✅ Unmark Suspicious' : '⚠️ Mark Suspicious').setStyle(isSuspicious ? ButtonStyle.Secondary : ButtonStyle.Danger),
    new ButtonBuilder().setCustomId(`deny_btn_${userId}`).setLabel('❌ Reject Visa').setStyle(ButtonStyle.Danger),
  )];
}

async function deletePendingMessage(appData, guild) {
  try {
    if (appData.pendingChannelId && appData.pendingMessageId) {
      const ch  = guild.channels.cache.get(appData.pendingChannelId);
      const msg = ch ? await ch.messages.fetch(appData.pendingMessageId).catch(() => null) : null;
      if (msg) await msg.delete().catch(() => {});
    }
  } catch (e) {
    console.error('Could not delete pending message:', e);
  }
}

async function sendQuestion(user, data) {
  const q   = questions[data.currentQuestion];
  const num = data.currentQuestion + 1;

  const embed = new EmbedBuilder()
    .setColor('#5865F2')
    .setTitle('🏛️ Project Rico RP LK — Visa Application')
    .setDescription(
      `**Question ${num} of ${questions.length}:**\n\n${q.label}` +
      (q.type === 'select' ? '\n\n*Please select an option below.*' : '')
    )
    .setFooter({ text: 'Project Rico RP LK Immigration' });

  if (q.type === 'select') {
    const menu = new StringSelectMenuBuilder()
      .setCustomId(`answer_select_${user.id}`)
      .setPlaceholder('Select your answer...')
      .addOptions(q.options.map((opt) => new StringSelectMenuOptionBuilder().setLabel(opt).setValue(opt)));
    await user.send({ embeds: [embed], components: [new ActionRowBuilder().addComponents(menu)] });
  } else {
    await user.send({ embeds: [embed] });
  }
}

/**
 * Notifies staff that a user was auto-flagged for AI answers.
 */
async function notifyStaffAiFlag(user, guild, questionLabel, retryCount) {
  const channel = guild.channels.cache.find((c) => c.name === CHANNEL_APPLICATIONS);
  if (!channel) return;

  const embed = new EmbedBuilder()
    .setColor('#FF0000')
    .setTitle('🤖 AI Detection — Auto-Flagged Suspicious')
    .setDescription(
      `**User:** ${user} (${user.username})\n` +
      `**Discord ID:** \`${user.id}\`\n\n` +
      `This applicant was **automatically flagged as suspicious** after failing the AI-detection check **${retryCount} times** on the following question:\n\n` +
      `> ${questionLabel}\n\n` +
      `Their application has been **terminated**. Please review manually.`
    )
    .setThumbnail(user.displayAvatarURL({ dynamic: true }))
    .setFooter({ text: 'Project Rico RP LK — AI Detection System' })
    .setTimestamp();

  await channel.send({ embeds: [embed] }).catch(() => {});
}

async function finalizeApplication(user, data) {
  const guild = client.guilds.cache.get(data.guildId);
  if (!guild) return;

  const channel = guild.channels.cache.find((c) => c.name === CHANNEL_APPLICATIONS);
  if (!channel) { console.log(`Channel "${CHANNEL_APPLICATIONS}" not found`); return; }

  const createdAt = Math.floor(user.createdTimestamp / 1000);
  const refNumber = generateRef();

  // Calculate overall AI score (average of checked questions only)
  const scoredEntries = data.aiScores.filter((s) => s != null);
  const avgAiScore = scoredEntries.length > 0
    ? Math.round(scoredEntries.reduce((a, b) => a + b, 0) / scoredEntries.length)
    : 0;

  // Auto-flag if average AI score is high
  const autoFlagged = avgAiScore >= AI_SCORE_THRESHOLD;

  completedApplications.set(user.id, {
    refNumber,
    answers:      data.answers,
    aiScores:     data.aiScores,
    avgAiScore,
    username:     user.username,
    userId:       user.id,
    createdAt,
    avatarURL:    user.displayAvatarURL({ dynamic: true }),
    submittedAt:  new Date().toISOString(),
    status:       'pending',
    actionBy:     null,
    actionById:   null,
    actionAt:     null,
    isSuspicious: autoFlagged,
    pendingMessageId: null,
    pendingChannelId: null,
  });

  if (autoFlagged) {
    suspiciousList.set(user.id, {
      discordName: user.username,
      icName:      data.answers[1] ?? 'Unknown',
      addedBy:     'AI Detection System',
      addedById:   client.user.id,
      addedAt:     new Date().toISOString(),
      reason:      `High average AI score: ${avgAiScore}/100`,
    });
  }

  // AI score badge
  let scoreBadge = '🟢 Low';
  if (avgAiScore >= 75)      scoreBadge = '🔴 Very High';
  else if (avgAiScore >= 51) scoreBadge = '🟠 Suspicious';
  else if (avgAiScore >= 21) scoreBadge = '🟡 Moderate';

  const embed = new EmbedBuilder()
    .setColor(autoFlagged ? '#FF6B00' : '#00ff88')
    .setTitle(`📋 New Visa Application — ${refNumber}${autoFlagged ? ' ⚠️ AUTO-FLAGGED' : ''}`)
    .setDescription(
      `**Reference:** \`${refNumber}\`\n` +
      `**Applicant:** ${user} (${user.username})\n` +
      `**Discord ID:** <@${user.id}>\n` +
      `**Account Created:** <t:${createdAt}:f>\n` +
      `**🤖 AI Score:** ${avgAiScore}/100 — ${scoreBadge}${autoFlagged ? '\n⚠️ **This applicant has been auto-flagged as suspicious due to high AI score.**' : ''}\n\n` +
      `**━━━━━━━━ Application Answers ━━━━━━━━**\n\n` +
      buildAnswersBlock(data.answers, data.aiScores)
    )
    .setThumbnail(user.displayAvatarURL({ dynamic: true }))
    .setFooter({ text: 'Project Rico RP LK Immigration' })
    .setTimestamp();

  await channel.send({ embeds: [embed], components: buildApplicationButtons(user.id, autoFlagged) });
}

// ─────────────────────────────────────────────
//  SLASH COMMAND REGISTRATION
// ─────────────────────────────────────────────
async function registerCommands() {
  const commands = [
    new SlashCommandBuilder()
      .setName('application')
      .setDescription('Look up a visa application by Discord user ID')
      .addStringOption((o) => o.setName('userid').setDescription('Discord User ID').setRequired(true))
      .toJSON(),

    new SlashCommandBuilder()
      .setName('suslist')
      .setDescription('View all flagged suspicious players')
      .toJSON(),

    new SlashCommandBuilder()
      .setName('allapplications')
      .setDescription('View overall application statistics and staff performance')
      .toJSON(),

    new SlashCommandBuilder()
      .setName('addsus')
      .setDescription('Manually add a player to the suspicious list')
      .addStringOption((o) => o.setName('userid').setDescription('Discord User ID').setRequired(true))
      .addStringOption((o) => o.setName('reason').setDescription('Reason for flagging').setRequired(false))
      .toJSON(),

    new SlashCommandBuilder()
      .setName('removesus')
      .setDescription('Remove a player from the suspicious list')
      .addStringOption((o) => o.setName('userid').setDescription('Discord User ID').setRequired(true))
      .toJSON(),

    new SlashCommandBuilder()
      .setName('clearapplication')
      .setDescription('Clear a visa application — allows the user to reapply immediately')
      .addStringOption((o) => o.setName('userid').setDescription('Discord User ID').setRequired(true))
      .toJSON(),
  ];

  const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);
  try {
    console.log('Registering slash commands...');
    await rest.put(Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID), { body: commands });
    console.log('✅ Slash commands registered.');
  } catch (err) {
    console.error('Failed to register slash commands:', err);
  }
}

// ─────────────────────────────────────────────
//  CLIENT
// ─────────────────────────────────────────────
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.GuildMembers,
  ],
});

// ─────────────────────────────────────────────
//  READY
// ─────────────────────────────────────────────
client.once('ready', async () => {
  console.log(`✅ Bot logged in as ${client.user.tag}`);
  await registerCommands();
});

// ─────────────────────────────────────────────
//  INTERACTIONS
// ─────────────────────────────────────────────
client.on('interactionCreate', async (interaction) => {
  try {

    // ── Apply Visa Button ──────────────────────────────────────────────────
    if (interaction.isButton() && interaction.customId === 'apply_visa') {
      const user = interaction.user;

      // ── Account age check ──
      const accountAgeMs = Date.now() - user.createdTimestamp;
      if (accountAgeMs < MIN_ACCOUNT_AGE_MS) {
        const daysOld    = Math.floor(accountAgeMs / (24 * 60 * 60 * 1000));
        const daysNeeded = 90 - daysOld;
        return interaction.reply({
          content:
            `❌ **You cannot apply at this time.**\n\n` +
            `Your Discord account must be at least **3 months (90 days) old** to apply for a visa.\n` +
            `Your account is currently **${daysOld} day(s) old**.\n` +
            `Please try again in **${daysNeeded} more day(s)**.`,
          flags: 64,
        });
      }

      // ── Rejection cooldown check ──
      const cooldownEntry = rejectionCooldowns.get(user.id);
      if (cooldownEntry) {
        const elapsed = Date.now() - cooldownEntry.rejectedAt;
        if (elapsed < COOLDOWN_MS) {
          const remaining = COOLDOWN_MS - elapsed;
          const days      = Math.ceil(remaining / (24 * 60 * 60 * 1000));
          const hours     = Math.ceil((remaining % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
          return interaction.reply({
            content:
              `❌ **You are currently on a reapply cooldown.**\n\n` +
              `Your previous application was rejected. You may reapply in **${days} day(s) and ${hours} hour(s)**.\n` +
              `If you believe this is an error, please contact a staff member.`,
            flags: 64,
          });
        } else {
          rejectionCooldowns.delete(user.id);
        }
      }

      // ── Already in progress? ──
      if (applicantData.has(user.id)) {
        return interaction.reply({ content: '❌ You already have an active application! Please finish it in your DMs.', flags: 64 });
      }

      applicantData.set(user.id, {
        answers:         [],
        aiScores:        [],   // parallel array — null for select/skipped questions
        currentQuestion: 0,
        guildId:         interaction.guild.id,
        aiRetries:       0,    // retry counter for current question
      });

      await interaction.reply({ content: '✅ Check your DMs to start the visa application!', flags: 64 });

      try {
        await sendQuestion(user, applicantData.get(user.id));
      } catch {
        console.log(`Could not DM ${user.tag}`);
        applicantData.delete(user.id);
        await interaction.followUp({ content: '❌ Could not send you a DM. Please enable DMs from server members and try again.', flags: 64 });
      }
      return;
    }

    // ── Select Menu Answer ─────────────────────────────────────────────────
    if (interaction.isStringSelectMenu() && interaction.customId.startsWith('answer_select_')) {
      const userId = interaction.customId.replace('answer_select_', '');
      if (interaction.user.id !== userId) return;

      const data = applicantData.get(userId);
      if (!data) return;

      data.answers.push(interaction.values[0]);
      data.aiScores.push(null); // no AI check for select questions

      const disabledMenu = StringSelectMenuBuilder.from(interaction.message.components[0].components[0]).setDisabled(true);
      await interaction.update({ components: [new ActionRowBuilder().addComponents(disabledMenu)] });

      if (data.currentQuestion + 1 < questions.length) {
        data.currentQuestion++;
        data.aiRetries = 0;
        await sendQuestion(interaction.user, data);
      } else {
        await finalizeApplication(interaction.user, data);
        applicantData.delete(userId);
        const doneEmbed = new EmbedBuilder()
          .setColor('#00ff88')
          .setTitle('✅ Application Submitted!')
          .setDescription('Your visa application has been submitted successfully!\nA staff member will review it soon and you will be notified here.')
          .setFooter({ text: 'Project Rico RP LK Immigration' });
        await interaction.user.send({ embeds: [doneEmbed] });
      }
      return;
    }

    // ── Mark / Unmark Suspicious ───────────────────────────────────────────
    if (interaction.isButton() && interaction.customId.startsWith('sus_btn_')) {
      if (!hasStaffPermission(interaction.member)) {
        return interaction.reply({ content: '❌ You do not have permission to do this.', flags: 64 });
      }

      const applicantId = interaction.customId.replace('sus_btn_', '');
      const appData     = completedApplications.get(applicantId);
      if (!appData) return interaction.reply({ content: '❌ Application not found.', flags: 64 });

      appData.isSuspicious = !appData.isSuspicious;

      if (appData.isSuspicious) {
        suspiciousList.set(applicantId, {
          discordName: appData.username,
          icName:      appData.answers[1] ?? 'Unknown',
          addedBy:     interaction.user.username,
          addedById:   interaction.user.id,
          addedAt:     new Date().toISOString(),
          reason:      'Flagged via application button',
        });
      } else {
        suspiciousList.delete(applicantId);
      }

      const newComponents = appData.status === 'interview'
        ? buildPostInterviewButtons(applicantId, appData.isSuspicious)
        : buildApplicationButtons(applicantId, appData.isSuspicious);

      await interaction.update({ components: newComponents });
      await interaction.followUp({
        content: appData.isSuspicious
          ? `⚠️ **${appData.username}** has been marked as **suspicious** by ${interaction.user.username}.`
          : `✅ **${appData.username}** has been **unmarked** as suspicious by ${interaction.user.username}.`,
        flags: 64,
      });
      return;
    }

    // ── Send to Interview ──────────────────────────────────────────────────
    if (interaction.isButton() && interaction.customId.startsWith('interview_btn_')) {
      if (!hasStaffPermission(interaction.member)) {
        return interaction.reply({ content: '❌ You do not have permission to do this.', flags: 64 });
      }

      const applicantId = interaction.customId.replace('interview_btn_', '');
      const guild       = interaction.guild;
      const member      = await guild.members.fetch(applicantId).catch(() => null);
      const applicant   = await client.users.fetch(applicantId).catch(() => null);
      const appData     = completedApplications.get(applicantId);

      await guild.roles.fetch();
      const pendingRole = guild.roles.cache.find((r) => r.name === ROLE_PENDING);
      if (member && pendingRole) {
        await member.roles.add(pendingRole).catch((e) => console.error('Failed to add Pending role:', e));
      } else {
        console.error('Interview role issue — member:', !!member, '| pendingRole:', !!pendingRole);
      }

      const pendingChannel = guild.channels.cache.find((c) => c.name === CHANNEL_PENDING);
      if (pendingChannel && applicant) {
        const pendingEmbed = new EmbedBuilder()
          .setColor('#FFA500')
          .setTitle('⏳ Application Pending Interview')
          .setDescription(
            `${applicant} **(${applicant.username})** has been moved to the **Interview Stage**.\n\n` +
            `A staff member will reach out to you soon!`
          )
          .setThumbnail(applicant.displayAvatarURL({ dynamic: true }))
          .setFooter({ text: 'Project Rico RP LK Immigration' })
          .setTimestamp();

        const pendingMsg = await pendingChannel.send({ embeds: [pendingEmbed] });

        if (appData) {
          appData.pendingMessageId = pendingMsg.id;
          appData.pendingChannelId = pendingChannel.id;
          appData.status           = 'interview';
        }
      }

      if (applicant) {
        const dmEmbed = new EmbedBuilder()
          .setColor('#FFA500')
          .setTitle('⏳ Application Moved to Interview Stage')
          .setDescription(
            'Your visa application has been reviewed and moved to the **Interview Stage**.\n\n' +
            'A staff member will reach out to you soon! Please be patient.'
          )
          .setFooter({ text: 'Project Rico RP LK Immigration' })
          .setTimestamp();
        await applicant.send({ embeds: [dmEmbed] }).catch(() => {});
      }

      await interaction.update({ components: buildPostInterviewButtons(applicantId, appData?.isSuspicious ?? false) });
      await interaction.followUp({ content: `✅ ${applicant?.username ?? applicantId} has been moved to the Interview stage.`, flags: 64 });
      return;
    }

    // ── Approve Visa ───────────────────────────────────────────────────────
    if (interaction.isButton() && interaction.customId.startsWith('approve_btn_')) {
      if (!hasStaffPermission(interaction.member)) {
        return interaction.reply({ content: '❌ You do not have permission to do this.', flags: 64 });
      }

      const applicantId = interaction.customId.replace('approve_btn_', '');
      const guild       = interaction.guild;
      const member      = await guild.members.fetch(applicantId).catch(() => null);
      const applicant   = await client.users.fetch(applicantId).catch(() => null);
      const appData     = completedApplications.get(applicantId);

      await guild.roles.fetch();
      const pendingRole   = guild.roles.cache.find((r) => r.name === ROLE_PENDING);
      const visaRole      = guild.roles.cache.find((r) => r.name === ROLE_VISA);
      const rejectedRole  = guild.roles.cache.find((r) => r.name === ROLE_REJECTED);
      const streamerRole  = guild.roles.cache.find((r) => r.name === 'PR LK STREAMER');

      if (member && pendingRole)  await member.roles.remove(pendingRole).catch((e)  => console.error('Remove pending failed:', e));
      if (member && rejectedRole) await member.roles.remove(rejectedRole).catch((e) => console.error('Remove rejected failed:', e));
      if (member && visaRole)     await member.roles.add(visaRole).catch((e)        => console.error('Add visa failed:', e));

      if (appData?.answers[8]?.toLowerCase() === 'yes' && member && streamerRole) {
        await member.roles.add(streamerRole).catch((e) => console.error('Add streamer failed:', e));
      }

      const approvedAt   = new Date();
      const approvedBy   = interaction.user.username;
      const approvedById = interaction.user.id;
      const timestamp    = Math.floor(approvedAt.getTime() / 1000);
      const displayName  = appData?.answers[0] ?? applicant?.username ?? applicantId;

      if (appData) {
        appData.status     = 'approved';
        appData.actionBy   = approvedBy;
        appData.actionById = approvedById;
        appData.actionAt   = approvedAt.toISOString();
      }

      trackStaffAction(approvedById, approvedBy, 'approved');

      if (appData) await deletePendingMessage(appData, guild);

      const statusChannel = guild.channels.cache.find((c) => c.name === CHANNEL_STATUS);
      if (statusChannel && applicant) {
        const publicEmbed = new EmbedBuilder()
          .setColor('#00ff88')
          .setTitle('✅ Visa Approved!')
          .setDescription(
            `Congratulations to **${displayName}** (${applicant})!\n\n` +
            `Your **PR LK VISA** has been approved. Welcome to **Project Rico RP LK**! 🎉\n\n` +
            `**Approved by:** ${approvedBy}\n` +
            `**Approved on:** <t:${timestamp}:f>`
          )
          .setThumbnail(applicant.displayAvatarURL({ dynamic: true }))
          .setImage(VISA_APPROVED_IMAGE)
          .setFooter({ text: 'Project Rico RP LK Immigration' })
          .setTimestamp();
        await statusChannel.send({ embeds: [publicEmbed] });
      }

      if (applicant) {
        const dmEmbed = new EmbedBuilder()
          .setColor('#00ff88')
          .setTitle('✅ Visa Approved!')
          .setDescription(
            `Congratulations **${displayName}**!\n\n` +
            `Your **PR LK VISA** application has been **APPROVED**! 🎉\n\n` +
            `Welcome to **Project Rico RP LK**! We look forward to seeing you in the city!`
          )
          .setImage(VISA_APPROVED_IMAGE)
          .setFooter({ text: 'Project Rico RP LK Immigration' })
          .setTimestamp();
        await applicant.send({ embeds: [dmEmbed] }).catch(() => {});
      }

      await interaction.update({ components: [] });
      await interaction.followUp({ content: `✅ ${applicant?.username ?? applicantId} has been approved!`, flags: 64 });
      return;
    }

    // ── Reject Visa ────────────────────────────────────────────────────────
    if (interaction.isButton() && interaction.customId.startsWith('deny_btn_')) {
      if (!hasStaffPermission(interaction.member)) {
        return interaction.reply({ content: '❌ You do not have permission to do this.', flags: 64 });
      }

      const applicantId = interaction.customId.replace('deny_btn_', '');
      const guild       = interaction.guild;
      const member      = await guild.members.fetch(applicantId).catch(() => null);
      const applicant   = await client.users.fetch(applicantId).catch(() => null);
      const appData     = completedApplications.get(applicantId);

      await guild.roles.fetch();
      const pendingRole  = guild.roles.cache.find((r) => r.name === ROLE_PENDING);
      const rejectedRole = guild.roles.cache.find((r) => r.name === ROLE_REJECTED);
      const visaRole     = guild.roles.cache.find((r) => r.name === ROLE_VISA);

      if (member && pendingRole)  await member.roles.remove(pendingRole).catch((e)  => console.error('Remove pending failed:', e));
      if (member && visaRole)     await member.roles.remove(visaRole).catch((e)     => console.error('Remove visa failed:', e));
      if (member && rejectedRole) await member.roles.add(rejectedRole).catch((e)    => console.error('Add rejected failed:', e));

      const rejectedAt   = new Date();
      const rejectedBy   = interaction.user.username;
      const rejectedById = interaction.user.id;
      const timestamp    = Math.floor(rejectedAt.getTime() / 1000);
      const displayName  = appData?.answers[0] ?? applicant?.username ?? applicantId;

      if (appData) {
        appData.status     = 'rejected';
        appData.actionBy   = rejectedBy;
        appData.actionById = rejectedById;
        appData.actionAt   = rejectedAt.toISOString();
      }

      rejectionCooldowns.set(applicantId, { rejectedAt: rejectedAt.getTime() });
      trackStaffAction(rejectedById, rejectedBy, 'rejected');

      if (appData) await deletePendingMessage(appData, guild);

      const statusChannel = guild.channels.cache.find((c) => c.name === CHANNEL_STATUS);
      if (statusChannel && applicant) {
        const publicEmbed = new EmbedBuilder()
          .setColor('#ff0000')
          .setTitle('❌ Visa Rejected')
          .setDescription(
            `We regret to inform you that the visa application for **${displayName}** (${applicant}) has been **rejected**.\n\n` +
            `Thank you for your interest in **Project Rico RP LK**.`
          )
          .setThumbnail(applicant.displayAvatarURL({ dynamic: true }))
          .setImage(VISA_REJECTED_IMAGE)
          .setFooter({ text: 'Project Rico RP LK Immigration' })
          .setTimestamp();
        await statusChannel.send({ embeds: [publicEmbed] });
      }

      if (applicant) {
        const dmEmbed = new EmbedBuilder()
          .setColor('#ff0000')
          .setTitle('❌ Visa Application Rejected')
          .setDescription(
            `Dear **${displayName}**,\n\n` +
            `Unfortunately, your **PR LK VISA** application has been **rejected**.\n\n` +
            `You may reapply after **7 days**.\n\n` +
            `We appreciate your interest in **Project Rico RP LK**.`
          )
          .setImage(VISA_REJECTED_IMAGE)
          .setFooter({ text: 'Project Rico RP LK Immigration' })
          .setTimestamp();
        await applicant.send({ embeds: [dmEmbed] }).catch(() => {});
      }

      await interaction.update({ components: [] });
      await interaction.followUp({ content: `✅ ${applicant?.username ?? applicantId}'s application has been rejected.`, flags: 64 });
      return;
    }

    // ════════════════════════════════════════════════════════════════════════
    //  SLASH COMMANDS
    // ════════════════════════════════════════════════════════════════════════

    if (!interaction.isChatInputCommand()) return;

    if (interaction.channel.name !== CHANNEL_COMMANDS) {
      return interaction.reply({ content: `❌ This command can only be used in the **${CHANNEL_COMMANDS}** channel.`, flags: 64 });
    }

    if (!hasStaffPermission(interaction.member)) {
      return interaction.reply({ content: '❌ You do not have permission to use this command.', flags: 64 });
    }

    // ── /application ───────────────────────────────────────────────────────
    if (interaction.commandName === 'application') {
      const userId  = interaction.options.getString('userid').trim().replace(/[<@!>]/g, '');
      const appData = completedApplications.get(userId);

      if (!appData) {
        return interaction.reply({ content: `❌ No application found for user ID \`${userId}\`.`, flags: 64 });
      }

      const applicant = await client.users.fetch(userId).catch(() => null);
      const userObj   = applicant ?? { id: userId, username: appData.username, toString: () => `<@${userId}>` };

      let scoreBadge = '🟢 Low';
      const avg = appData.avgAiScore ?? 0;
      if (avg >= 75)      scoreBadge = '🔴 Very High';
      else if (avg >= 51) scoreBadge = '🟠 Suspicious';
      else if (avg >= 21) scoreBadge = '🟡 Moderate';

      const aiLine = `**🤖 AI Score:** ${avg}/100 — ${scoreBadge}\n`;

      if (appData.status === 'approved' || appData.status === 'rejected') {
        const isApproved  = appData.status === 'approved';
        const actionLabel = isApproved ? 'Approved' : 'Rejected';
        const color       = isApproved ? '#00ff88' : '#ff0000';
        const icon        = isApproved ? '✅' : '❌';
        const timestamp   = Math.floor(new Date(appData.actionAt).getTime() / 1000);

        const embed = new EmbedBuilder()
          .setColor(color)
          .setTitle(`📋 Visa Application [${appData.refNumber}] — ${icon} ${actionLabel}`)
          .setDescription(
            `**Reference:** \`${appData.refNumber}\`\n` +
            `**Applicant:** ${userObj} (${appData.username})\n` +
            `**Discord ID:** <@${userId}>\n` +
            `**Account Created:** <t:${appData.createdAt}:f>\n` +
            `**Submitted:** <t:${Math.floor(new Date(appData.submittedAt).getTime() / 1000)}:f>\n` +
            `**Status:** ${icon} **${actionLabel}**\n` +
            `**${actionLabel} by:** ${appData.actionBy}\n` +
            `**${actionLabel} on:** <t:${timestamp}:f>\n` +
            `**Suspicious Flag:** ${appData.isSuspicious ? '⚠️ Yes' : '✅ No'}\n` +
            aiLine +
            `\n**━━━━━━━━ Application Answers ━━━━━━━━**\n\n` +
            buildAnswersBlock(appData.answers, appData.aiScores)
          )
          .setThumbnail(appData.avatarURL)
          .setFooter({ text: 'Project Rico RP LK Immigration — Application Closed' })
          .setTimestamp();

        return interaction.reply({ embeds: [embed], flags: 64 });
      }

      const statusLabel = appData.status === 'interview' ? '⏳ In Interview' : '🕐 Pending Review';

      const embed = new EmbedBuilder()
        .setColor('#5865F2')
        .setTitle(`📋 Visa Application Lookup — ${appData.refNumber}`)
        .setDescription(
          `**Reference:** \`${appData.refNumber}\`\n` +
          `**Applicant:** ${userObj} (${appData.username})\n` +
          `**Discord ID:** <@${userId}>\n` +
          `**Account Created:** <t:${appData.createdAt}:f>\n` +
          `**Submitted:** <t:${Math.floor(new Date(appData.submittedAt).getTime() / 1000)}:f>\n` +
          `**Status:** ${statusLabel}\n` +
          `**Suspicious Flag:** ${appData.isSuspicious ? '⚠️ Yes' : '✅ No'}\n` +
          aiLine +
          `\n**━━━━━━━━ Application Answers ━━━━━━━━**\n\n` +
          buildAnswersBlock(appData.answers, appData.aiScores)
        )
        .setThumbnail(appData.avatarURL)
        .setFooter({ text: 'Project Rico RP LK Immigration' })
        .setTimestamp();

      const components = appData.status === 'interview'
        ? buildPostInterviewButtons(userId, appData.isSuspicious)
        : buildApplicationButtons(userId, appData.isSuspicious);

      await interaction.reply({ embeds: [embed], components, flags: 64 });
      return;
    }

    // ── /allapplications ───────────────────────────────────────────────────
    if (interaction.commandName === 'allapplications') {
      let totalPending   = 0;
      let totalInterview = 0;
      let totalApproved  = 0;
      let totalRejected  = 0;

      for (const [, app] of completedApplications) {
        if (app.status === 'pending')        totalPending++;
        else if (app.status === 'interview') totalInterview++;
        else if (app.status === 'approved')  totalApproved++;
        else if (app.status === 'rejected')  totalRejected++;
      }

      const totalAll = completedApplications.size;

      let staffBlock = '';
      if (staffStats.size === 0) {
        staffBlock = '*No staff actions recorded yet.*';
      } else {
        for (const [, s] of staffStats) {
          staffBlock +=
            `👤 **${s.username}**\n` +
            `> ✅ Approved: **${s.approved}** | ❌ Rejected: **${s.rejected}**\n\n`;
        }
      }

      const embed = new EmbedBuilder()
        .setColor('#5865F2')
        .setTitle('📊 Project Rico — Visa Application Statistics')
        .setDescription(
          `**Total Applications:** ${totalAll}\n\n` +
          `🕐 **Pending Review:** ${totalPending}\n` +
          `⏳ **In Interview:** ${totalInterview}\n` +
          `✅ **Approved:** ${totalApproved}\n` +
          `❌ **Rejected:** ${totalRejected}\n\n` +
          `**━━━━━━━━ Staff Performance ━━━━━━━━**\n\n` +
          staffBlock
        )
        .setFooter({ text: 'Project Rico RP LK Immigration' })
        .setTimestamp();

      return interaction.reply({ embeds: [embed], flags: 64 });
    }

    // ── /suslist ───────────────────────────────────────────────────────────
    if (interaction.commandName === 'suslist') {
      if (suspiciousList.size === 0) {
        return interaction.reply({ content: '✅ No suspicious players flagged at the moment.', flags: 64 });
      }

      let listText = '';
      let index = 1;
      for (const [uid, data] of suspiciousList.entries()) {
        const addedAtTs = data.addedAt ? Math.floor(new Date(data.addedAt).getTime() / 1000) : null;
        listText +=
          `**${index}.** <@${uid}> (${data.discordName})\n` +
          `> 🎭 IC Name: **${data.icName}**\n` +
          `> 🚩 Flagged by: **${data.addedBy ?? 'Unknown'}**\n` +
          (data.reason ? `> 📝 Reason: ${data.reason}\n` : '') +
          (addedAtTs ? `> 🕐 Added: <t:${addedAtTs}:f>\n` : '') +
          `\n`;
        index++;
      }

      const embed = new EmbedBuilder()
        .setColor('#FF6B00')
        .setTitle('⚠️ Suspicious Players List')
        .setDescription(listText)
        .setFooter({ text: `Project Rico RP LK Immigration • ${suspiciousList.size} player(s) flagged` })
        .setTimestamp();

      return interaction.reply({ embeds: [embed], flags: 64 });
    }

    // ── /addsus ────────────────────────────────────────────────────────────
    if (interaction.commandName === 'addsus') {
      const targetId = interaction.options.getString('userid').trim().replace(/[<@!>]/g, '');
      const reason   = interaction.options.getString('reason') ?? 'No reason provided';

      const targetUser = await client.users.fetch(targetId).catch(() => null);
      if (!targetUser) {
        return interaction.reply({ content: `❌ Could not find a user with ID \`${targetId}\`.`, flags: 64 });
      }

      const appData = completedApplications.get(targetId);
      const icName  = appData?.answers[1] ?? 'N/A';

      if (appData) appData.isSuspicious = true;

      suspiciousList.set(targetId, {
        discordName: targetUser.username,
        icName,
        addedBy:   interaction.user.username,
        addedById: interaction.user.id,
        addedAt:   new Date().toISOString(),
        reason,
      });

      const embed = new EmbedBuilder()
        .setColor('#FF6B00')
        .setTitle('⚠️ Player Added to Suspicious List')
        .setDescription(
          `**User:** ${targetUser} (${targetUser.username})\n` +
          `**Discord ID:** \`${targetId}\`\n` +
          `**IC Name:** ${icName}\n` +
          `**Reason:** ${reason}\n` +
          `**Added by:** ${interaction.user.username}`
        )
        .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
        .setFooter({ text: 'Project Rico RP LK Immigration' })
        .setTimestamp();

      return interaction.reply({ embeds: [embed], flags: 64 });
    }

    // ── /removesus ─────────────────────────────────────────────────────────
    if (interaction.commandName === 'removesus') {
      const targetId = interaction.options.getString('userid').trim().replace(/[<@!>]/g, '');

      if (!suspiciousList.has(targetId)) {
        return interaction.reply({ content: `❌ User \`${targetId}\` is not on the suspicious list.`, flags: 64 });
      }

      const susEntry = suspiciousList.get(targetId);
      suspiciousList.delete(targetId);

      const appData = completedApplications.get(targetId);
      if (appData) appData.isSuspicious = false;

      const embed = new EmbedBuilder()
        .setColor('#00ff88')
        .setTitle('✅ Player Removed from Suspicious List')
        .setDescription(
          `**User:** ${susEntry.discordName} (<@${targetId}>)\n` +
          `**IC Name:** ${susEntry.icName}\n` +
          `**Originally flagged by:** ${susEntry.addedBy ?? 'Unknown'}\n` +
          `**Removed by:** ${interaction.user.username}`
        )
        .setFooter({ text: 'Project Rico RP LK Immigration' })
        .setTimestamp();

      return interaction.reply({ embeds: [embed], flags: 64 });
    }

    // ── /clearapplication ──────────────────────────────────────────────────
    if (interaction.commandName === 'clearapplication') {
      const targetId = interaction.options.getString('userid').trim().replace(/[<@!>]/g, '');

      if (!completedApplications.has(targetId)) {
        return interaction.reply({ content: `❌ No completed application found for user ID \`${targetId}\`.`, flags: 64 });
      }

      const appData   = completedApplications.get(targetId);
      const refNumber = appData.refNumber;
      const username  = appData.username;

      completedApplications.delete(targetId);
      rejectionCooldowns.delete(targetId);

      const guild  = interaction.guild;
      const member = await guild.members.fetch(targetId).catch(() => null);
      if (member) {
        const pendingRole  = guild.roles.cache.find((r) => r.name === ROLE_PENDING);
        const rejectedRole = guild.roles.cache.find((r) => r.name === ROLE_REJECTED);
        const visaRole     = guild.roles.cache.find((r) => r.name === ROLE_VISA);
        if (pendingRole)  await member.roles.remove(pendingRole).catch(() => {});
        if (rejectedRole) await member.roles.remove(rejectedRole).catch(() => {});
        if (visaRole)     await member.roles.remove(visaRole).catch(() => {});
      }

      const targetUser = await client.users.fetch(targetId).catch(() => null);
      if (targetUser) {
        const dmEmbed = new EmbedBuilder()
          .setColor('#5865F2')
          .setTitle('📋 Application Cleared')
          .setDescription(
            `Your previous visa application (\`${refNumber}\`) has been **cleared** by a staff member.\n\n` +
            `You are now able to **reapply immediately** by visiting the application channel.`
          )
          .setFooter({ text: 'Project Rico RP LK Immigration' })
          .setTimestamp();
        await targetUser.send({ embeds: [dmEmbed] }).catch(() => {});
      }

      const embed = new EmbedBuilder()
        .setColor('#5865F2')
        .setTitle('🗑️ Application Cleared')
        .setDescription(
          `**Application \`${refNumber}\`** for **${username}** (<@${targetId}>) has been cleared.\n\n` +
          `✅ Rejection cooldown removed — they can reapply immediately.\n` +
          `✅ All visa-related roles have been removed.\n` +
          `**Cleared by:** ${interaction.user.username}`
        )
        .setFooter({ text: 'Project Rico RP LK Immigration' })
        .setTimestamp();

      return interaction.reply({ embeds: [embed], flags: 64 });
    }

  } catch (error) {
    console.error('Interaction error:', error);
  }
});

// ─────────────────────────────────────────────
//  MESSAGE HANDLER (DM answers + !visa-setup)
// ─────────────────────────────────────────────
client.on('messageCreate', async (message) => {
  if (message.author.bot) return;

  // !visa-setup
  if (message.content === '!visa-setup') {
    if (message.channel.type === ChannelType.DM) return;
    if (!message.member.permissions.has('Administrator')) {
      return message.reply('❌ You need Administrator permissions!');
    }

    const embed = new EmbedBuilder()
      .setColor('#5865F2')
      .setTitle('🏛️ Project Rico RP LK — Visa Application')
      .setDescription(
        'Welcome to the **Project Rico RP LK** visa application portal!\n\n' +
        'Click the button below to begin your visa application process.\n' +
        'The application will be conducted via **Direct Messages**.\n\n' +
        '> ⚠️ Please ensure your DMs are **open** before applying.\n' +
        '> ⚠️ Your Discord account must be at least **3 months old** to apply.'
      )
      .setFooter({ text: 'Project Rico RP LK Immigration' });

    const button = new ButtonBuilder().setCustomId('apply_visa').setLabel('🪪 Apply for Visa').setStyle(ButtonStyle.Primary);

    await message.channel.send({ embeds: [embed], components: [new ActionRowBuilder().addComponents(button)] });
    await message.react('✅');
    return;
  }

  // ── DM text answers ────────────────────────────────────────────────────
  if (message.channel.type !== ChannelType.DM) return;

  const userId = message.author.id;
  if (!applicantData.has(userId)) return;

  const data = applicantData.get(userId);
  const q    = questions[data.currentQuestion];

  if (q.type === 'select') return;

  const answer = message.content.trim();

  // ── AI Detection (skip purely factual questions) ────────────────────────
  const shouldCheck = !SKIP_AI_CHECK_IDS.has(q.id);

  if (shouldCheck) {
    // Show a "checking" indicator
    const checkingMsg = await message.reply('🤖 *Checking your answer...*');

    const { score, reason } = await checkAiScore(q.label, answer);

    await checkingMsg.delete().catch(() => {});

    if (score >= AI_SCORE_THRESHOLD) {
      data.aiRetries++;

      // Auto-flag and terminate after max retries
      if (data.aiRetries >= AI_MAX_RETRIES) {
        applicantData.delete(userId);

        // Add to suspicious list
        suspiciousList.set(userId, {
          discordName: message.author.username,
          icName:      data.answers[1] ?? 'Unknown',
          addedBy:     'AI Detection System',
          addedById:   client.user.id,
          addedAt:     new Date().toISOString(),
          reason:      `Failed AI detection ${AI_MAX_RETRIES} times on question: "${q.label.substring(0, 60)}..."`,
        });

        // Notify staff
        const guild = client.guilds.cache.find((g) => g.id === data.guildId);
        if (guild) await notifyStaffAiFlag(message.author, guild, q.label, AI_MAX_RETRIES);

        const terminatedEmbed = new EmbedBuilder()
          .setColor('#FF0000')
          .setTitle('🚫 Application Terminated')
          .setDescription(
            `Your application has been **terminated** because our system detected AI-generated answers **${AI_MAX_RETRIES} times**.\n\n` +
            `You have been flagged for staff review. If you believe this is a mistake, please contact a staff member directly.\n\n` +
            `**Please note:** Using AI to answer application questions is not allowed. We want to hear from *you*, in your own words.`
          )
          .setFooter({ text: 'Project Rico RP LK Immigration — AI Detection System' })
          .setTimestamp();

        await message.author.send({ embeds: [terminatedEmbed] }).catch(() => {});
        return;
      }

      // Warn and ask to retry
      const retriesLeft = AI_MAX_RETRIES - data.aiRetries;
      const warnEmbed = new EmbedBuilder()
        .setColor('#FF6B00')
        .setTitle('⚠️ AI-Generated Answer Detected')
        .setDescription(
          `Our system has detected that your answer may have been **generated by AI**.\n\n` +
          `**AI Score:** ${score}/100\n` +
          `**Reason:** ${reason}\n\n` +
          `Please rewrite your answer **in your own words**. Be natural, personal, and genuine — we want to hear from *you*!\n\n` +
          `⚠️ **${retriesLeft} attempt(s) remaining** before your application is terminated and flagged for review.`
        )
        .setFooter({ text: 'Project Rico RP LK Immigration — AI Detection System' })
        .setTimestamp();

      await message.author.send({ embeds: [warnEmbed] });

      // Re-send the same question
      await sendQuestion(message.author, data);
      return;
    }

    // Score is fine — record it
    data.aiScores.push(score);
  } else {
    // Factual/data-entry question — no AI check
    data.aiScores.push(null);
  }

  // Reset retry counter for next question
  data.aiRetries = 0;
  data.answers.push(answer);

  if (data.currentQuestion + 1 < questions.length) {
    data.currentQuestion++;
    await sendQuestion(message.author, data);
  } else {
    await finalizeApplication(message.author, data);
    applicantData.delete(userId);

    const doneEmbed = new EmbedBuilder()
      .setColor('#00ff88')
      .setTitle('✅ Application Submitted!')
      .setDescription('Your visa application has been submitted successfully!\nA staff member will review it and notify you here.')
      .setFooter({ text: 'Project Rico RP LK Immigration' });

    await message.reply({ embeds: [doneEmbed] });
  }
});

// ─────────────────────────────────────────────
//  LOGIN
// ─────────────────────────────────────────────
client.login(process.env.DISCORD_TOKEN);

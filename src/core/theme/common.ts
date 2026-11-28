import { StyleSheet } from "react-native";
import { tokens } from "./tokens";

const { colors, spacing, radii, typography, elevation } = tokens;

export const common = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  scrollContent: {
    padding: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxxl + spacing.sm,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    ...elevation.raised,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: spacing.lg,
    ...elevation.flat,
  },
  statLabel: {
    color: colors.textMuted,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
    marginBottom: spacing.xs,
  },
  statValue: {
    color: colors.textMain,
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.extrabold,
    fontVariant: typography.tabularNums,
  },
  statSub: {
    color: colors.textMuted,
    fontSize: typography.sizes.xs,
    marginTop: spacing.xs,
  },
  label: {
    color: colors.textMain,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    marginBottom: spacing.xs,
  },
  input: {
    backgroundColor: colors.surfaceElevated,
    color: colors.textMain,
    padding: spacing.md,
    borderRadius: radii.sm,
    marginBottom: spacing.md,
    fontSize: typography.sizes.sm,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 44,
  },
  btn: {
    backgroundColor: colors.brand,
    padding: spacing.md,
    borderRadius: radii.sm,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    minHeight: 44,
  },
  btnSecondary: {
    backgroundColor: colors.surfaceElevated,
    padding: spacing.md,
    borderRadius: radii.sm,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 44,
  },
  btnText: {
    color: colors.white,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
  },
  btnSecondaryText: {
    color: colors.textMuted,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
  },
  row: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "center" as const,
  },
  sectionTitle: {
    color: colors.textMain,
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.extrabold,
  },
  sectionSubtitle: {
    color: colors.textMuted,
    fontSize: typography.sizes.xs,
    marginTop: spacing.xs,
    fontWeight: typography.weights.medium,
  },
  emptyState: {
    textAlign: "center" as const,
    color: colors.textMuted,
    padding: spacing.xxxl,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.medium,
  },
});

export default common;

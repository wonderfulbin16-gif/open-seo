import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Seg } from "@/client/components/optic";
import { useLocale } from "@/client/lib/locale";
import { setDistanceUnit } from "@/serverFunctions/distance-unit";
import { DistanceUnit } from "@/shared/distance-unit";
import { distanceUnitQueryOptions } from "./distanceUnitQueries";
import { Row } from "./optic/layout";

export function DistanceUnitSetting() {
  const { t } = useLocale();
  const queryClient = useQueryClient();
  const query = useQuery(distanceUnitQueryOptions());
  const save = useMutation({
    mutationFn: (unit: DistanceUnit) => setDistanceUnit({ data: { unit } }),
    onSuccess: (_, unit) => {
      queryClient.setQueryData(distanceUnitQueryOptions().queryKey, unit);
      toast.success(
        unit === DistanceUnit.Mi
          ? t("Distances now show in miles", "距离现以英里显示")
          : t("Distances now show in kilometers", "距离现以公里显示"),
      );
    },
    onError: () =>
      toast.error(
        t("We couldn't save your distance unit.", "无法保存距离单位。"),
      ),
  });

  return (
    <Row label={t("Distances", "距离")}>
      {query.data ? (
        <Seg
          label={t("Distance unit", "距离单位")}
          options={[
            {
              value: DistanceUnit.Mi,
              label: t("Miles", "英里"),
              disabled: save.isPending,
            },
            {
              value: DistanceUnit.Km,
              label: t("Kilometers", "公里"),
              disabled: save.isPending,
            },
          ]}
          value={save.isPending ? save.variables : query.data}
          onChange={(unit) => {
            if (unit !== query.data) save.mutate(unit);
          }}
        />
      ) : (
        // Keeps the row's height while the saved unit loads.
        <span className="o-ghost" style={{ width: 160, height: 32 }} />
      )}
    </Row>
  );
}

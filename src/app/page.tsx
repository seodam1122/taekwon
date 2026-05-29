import CreateReportWorkflow from "@/components/CreateReportWorkflow";

export default function HomePage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">새 성장 리포트 변환</h1>
        <p className="mt-1 text-neutral-500">
          이미지를 업로드해 표 데이터로 바꾸고, 이번 달과 지난 달 점수를 비교한 뒤 저장하세요.
        </p>
      </div>
      <CreateReportWorkflow />
    </div>
  );
}

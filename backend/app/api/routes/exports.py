from fastapi import APIRouter, Depends

from backend.app.api.deps import get_export_service
from backend.app.schemas.export import ExportRequest, ExportResponse
from backend.app.services.export_service import ExportService

router = APIRouter(prefix="/api/comments", tags=["exports"])


@router.post("/export", response_model=ExportResponse)
async def export_comments(
    request: ExportRequest,
    export_service: ExportService = Depends(get_export_service),
) -> ExportResponse:
    return export_service.export(request)

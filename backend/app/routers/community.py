from fastapi import APIRouter, HTTPException, Depends, status
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.models.community_issue import CommunityIssue
from app.models.community_response import CommunityResponse
from app.models.community_report import CommunityReport
from app.schemas.community import IssueCreate, IssueRead, ResponseCreate, ResponseRead, ReportCreate, RESPONSE_MAX_WORDS
from app.utils.content_filter import is_content_allowed, word_count

router = APIRouter(prefix="/api/community", tags=["community"])

# Helper to count responses for an issue
def _response_count(db: Session, issue_id: int) -> int:
    return db.query(CommunityResponse).filter(CommunityResponse.issue_id == issue_id).count()

@router.get("/issues", response_model=List[IssueRead])
def list_issues(db: Session = Depends(get_db)):
    issues = (
        db.query(CommunityIssue)
        .filter(CommunityIssue.status == "published")
        .order_by(CommunityIssue.created_at.desc())
        .all()
    )
    # Attach response count to each IssueRead instance
    result = []
    for i in issues:
        issue_data = IssueRead.model_validate(i)
        issue_data.response_count = _response_count(db, i.id)
        result.append(issue_data)
    return result

@router.get("/issues/{issue_id}", response_model=IssueRead)
def get_issue(issue_id: int, db: Session = Depends(get_db)):
    issue = db.query(CommunityIssue).filter(CommunityIssue.id == issue_id, CommunityIssue.status == "published").first()
    if not issue:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Issue not found")
    issue_data = IssueRead.model_validate(issue)
    issue_data.response_count = _response_count(db, issue.id)
    return issue_data

@router.get("/issues/{issue_id}/responses", response_model=List[ResponseRead])
def list_responses(issue_id: int, db: Session = Depends(get_db)):
    # Ensure the issue exists
    issue = db.query(CommunityIssue).filter(CommunityIssue.id == issue_id, CommunityIssue.status == "published").first()
    if not issue:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Issue not found")
    responses = (
        db.query(CommunityResponse)
        .filter(CommunityResponse.issue_id == issue_id, CommunityResponse.status == "published")
        .order_by(CommunityResponse.created_at.asc())
        .all()
    )
    return [ResponseRead.model_validate(r) for r in responses]

@router.post("/issues", response_model=IssueRead, status_code=status.HTTP_201_CREATED)
def create_issue(payload: IssueCreate, db: Session = Depends(get_db)):
    if not is_content_allowed(payload.description, max_length=1000):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Content not allowed")
    issue = CommunityIssue(
        category=payload.category,
        description=payload.description,
        status="published",
    )
    db.add(issue)
    db.commit()
    db.refresh(issue)
    issue_data = IssueRead.model_validate(issue)
    issue_data.response_count = 0
    return issue_data

@router.post("/issues/{issue_id}/responses", response_model=ResponseRead, status_code=status.HTTP_201_CREATED)
def create_response(issue_id: int, payload: ResponseCreate, db: Session = Depends(get_db)):
    if word_count(payload.content) > RESPONSE_MAX_WORDS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Response must be {RESPONSE_MAX_WORDS} words or fewer.",
        )
    if not is_content_allowed(payload.content, max_length=1500):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Content not allowed")
    issue = db.query(CommunityIssue).filter(CommunityIssue.id == issue_id, CommunityIssue.status == "published").first()
    if not issue:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Issue not found")
    response = CommunityResponse(
        issue_id=issue_id,
        content=payload.content,
        status="published",
    )
    db.add(response)
    db.commit()
    db.refresh(response)
    return ResponseRead.model_validate(response)

@router.post("/reports", status_code=status.HTTP_201_CREATED)
def report_content(payload: ReportCreate, db: Session = Depends(get_db)):
    # Validate that at least one of issue_id or response_id is provided and exists
    if payload.issue_id is None and payload.response_id is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Must specify issue_id or response_id")
    if payload.issue_id is not None:
        issue = db.query(CommunityIssue).filter(CommunityIssue.id == payload.issue_id).first()
        if not issue:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Issue not found")
    if payload.response_id is not None:
        response = db.query(CommunityResponse).filter(CommunityResponse.id == payload.response_id).first()
        if not response:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Response not found")
    report = CommunityReport(
        issue_id=payload.issue_id,
        response_id=payload.response_id,
        reason=payload.reason,
        status="pending",
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return {"id": report.id, "status": report.status}
